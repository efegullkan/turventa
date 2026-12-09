import { Op } from "sequelize";
import { Package, Subscription } from "../models";
import type { PackageFeatures } from "../models/package.model";
import type { SubscriptionStatus } from "../models/subscription.model";
import type { SuperAdmin } from "../models/super-admin.model";
import { TRIAL_DAYS } from "@turventa/shared";
import { AppError } from "../utils/app-error";
import { recordAuditLog } from "./audit-log.service";
import { assertValidSubscriptionTransition } from "./subscription-transitions";


export interface EffectiveLimits {
  maxTours: number | null;
  maxUsers: number | null;
  maxCampaigns: number | null;
  maxBlogPosts: number | null;
  customDomainEnabled: boolean;
  features: PackageFeatures;
  subscriptionStatus: SubscriptionStatus | null;
  packageName: string | null;
}

/** Everything except tour/user creation and the reporting export trusts this
 * as the one place that resolves "what is this agency currently allowed to
 * do". An agency with no subscription row at all (legacy accounts, or this
 * migration's rollout moment) is treated as unrestricted — the safe default
 * the spec asks for, so no existing account loses access or data because a
 * subscription record happens not to exist yet. */
export async function getEffectiveLimits(acentaId: string): Promise<EffectiveLimits> {
  const subscription = await Subscription.findOne({
    where: { acentaId },
    include: [{ model: Package, as: "package" }],
  });
  const pkg = (subscription as (Subscription & { package?: Package }) | null)?.package;

  if (!subscription || !pkg) {
    return {
      maxTours: null,
      maxUsers: null,
      maxCampaigns: null,
      maxBlogPosts: null,
      customDomainEnabled: false,
      features: {},
      subscriptionStatus: null,
      packageName: null,
    };
  }

  return {
    maxTours: pkg.maxTours,
    maxUsers: pkg.maxUsers,
    maxCampaigns: pkg.maxCampaigns,
    maxBlogPosts: pkg.maxBlogPosts,
    customDomainEnabled: pkg.customDomainEnabled,
    features: pkg.features ?? {},
    subscriptionStatus: subscription.status,
    packageName: pkg.name,
  };
}

/** Called once, at the end of agency registration. Never allowed to fail
 * registration itself — if no active package is configured yet (shouldn't
 * happen outside a broken deploy, since packages are seeded by migration),
 * the agency simply ends up with no subscription row, which getEffectiveLimits
 * already treats as unrestricted.
 *
 * `preferredPackageId` is the plan the signup form let the user pick. It's
 * trusted only if it still resolves to an active package at the moment of
 * registration (a package can be deactivated between page load and submit);
 * otherwise this silently falls back to the cheapest active package rather
 * than failing registration over a pricing-page staleness issue.
 *
 * The 30-day free trial is an entry-level offer: only the cheapest active
 * package (the "Başlangıç" tier, by convention — whichever package an admin
 * prices the lowest) grants it. Choosing any other plan at signup skips the
 * trial entirely: since there's no payment collection yet, that plan is
 * approved immediately as an `active` subscription with a one-month period,
 * which an admin can extend or change from /admin/acenteler. */
export async function createInitialSubscription(acentaId: string, preferredPackageId?: string | null): Promise<void> {
  const cheapestActivePackage = await Package.findOne({
    where: { isActive: true },
    order: [["monthlyPrice", "ASC"]],
  });
  if (!cheapestActivePackage) {
    console.warn("createInitialSubscription: no active package configured — skipping subscription setup.");
    return;
  }

  const chosenPackage = preferredPackageId
    ? (await Package.findOne({ where: { id: preferredPackageId, isActive: true } })) ?? cheapestActivePackage
    : cheapestActivePackage;

  const now = new Date();

  if (chosenPackage.id === cheapestActivePackage.id) {
    const trialEndsAt = new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
    await Subscription.create({
      acentaId,
      packageId: chosenPackage.id,
      status: "trial",
      trialStartsAt: now,
      trialEndsAt,
    });
    return;
  }

  const currentPeriodEnd = new Date(now);
  currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1);

  await Subscription.create({
    acentaId,
    packageId: chosenPackage.id,
    status: "active",
    currentPeriodStart: now,
    currentPeriodEnd,
  });
}

/** Throws a 403 with an upgrade hint unless the current plan includes
 * `feature`. An agency with no subscription, or a plan that predates the
 * flag, is unrestricted — see getEffectiveLimits. */
export type GatedFeature = "premiumDesigns" | "advancedReports" | "reporting" | "blog" | "calendar" | "reviewReplies";

export async function assertFeatureEnabled(acentaId: string, feature: GatedFeature, message: string): Promise<void> {
  const { features } = await getEffectiveLimits(acentaId);
  if (features[feature] === false) {
    throw new AppError(message, 403);
  }
}

export async function getSubscriptionForAgency(acentaId: string): Promise<Subscription | null> {
  return Subscription.findOne({ where: { acentaId }, include: [{ model: Package, as: "package" }] });
}

export interface ListSubscriptionsFilters {
  status?: SubscriptionStatus;
  page: number;
  pageSize: number;
}

export async function listSubscriptions(filters: ListSubscriptionsFilters) {
  const where = filters.status ? { status: filters.status } : {};
  const { rows, count } = await Subscription.findAndCountAll({
    where,
    include: [
      { model: Package, as: "package" },
      { association: "agency", attributes: ["id", "name", "slug", "status"] },
    ],
    order: [["updatedAt", "DESC"]],
    limit: filters.pageSize,
    offset: (filters.page - 1) * filters.pageSize,
  });
  return { items: rows, total: count };
}

async function requireSubscription(acentaId: string): Promise<Subscription> {
  const subscription = await Subscription.findOne({ where: { acentaId } });
  if (!subscription) {
    throw new AppError("Bu acente için abonelik kaydı bulunamadı.", 404);
  }
  return subscription;
}

export async function changePlan(
  acentaId: string,
  packageId: string,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  const newPackage = await Package.findOne({ where: { id: packageId, isActive: true } });
  if (!newPackage) {
    throw new AppError("Seçilen paket bulunamadı veya pasif durumda.", 404);
  }

  // An agency with no subscription row yet (legacy accounts) gets one the
  // same way a fresh signup would, instead of hitting a dead end.
  const existing = await Subscription.findOne({ where: { acentaId } });
  if (!existing) {
    await createInitialSubscription(acentaId, newPackage.id);
    const created = (await getSubscriptionForAgency(acentaId)) ?? (await requireSubscription(acentaId));
    await recordAuditLog({
      admin,
      action: "subscription.change_plan",
      targetType: "subscription",
      targetId: created.id,
      reason,
      changes: { fromPackageId: null, toPackageId: newPackage.id, toPackageName: newPackage.name },
    });
    return created;
  }

  const subscription = existing;

  const oldPackageId = subscription.packageId;
  subscription.packageId = newPackage.id;
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.change_plan",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: { fromPackageId: oldPackageId, toPackageId: newPackage.id, toPackageName: newPackage.name },
  });

  return subscription;
}

export async function changeStatus(
  acentaId: string,
  status: SubscriptionStatus,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  const subscription = await requireSubscription(acentaId);
  assertValidSubscriptionTransition(subscription.status, status);

  const fromStatus = subscription.status;
  subscription.status = status;
  if (status === "cancelled") {
    subscription.cancelledAt = new Date();
    subscription.cancelReason = reason;
  }
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.change_status",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: { fromStatus, toStatus: status },
  });

  return subscription;
}

export async function extendPeriod(
  acentaId: string,
  currentPeriodEnd: Date,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  const subscription = await requireSubscription(acentaId);
  const previousEnd = subscription.currentPeriodEnd;

  if (!subscription.currentPeriodStart) {
    subscription.currentPeriodStart = new Date();
  }
  subscription.currentPeriodEnd = currentPeriodEnd;
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.extend_period",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: {
      fromCurrentPeriodEnd: previousEnd ? previousEnd.toISOString() : null,
      toCurrentPeriodEnd: currentPeriodEnd.toISOString(),
    },
  });

  return subscription;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Payment received, add N days" — the one renewal action. It always ends
 * with an active subscription: a trial converts to paid, a lapsed or
 * cancelled one is reinstated, and an active one simply gets longer (from
 * its current end, or from today if that already passed). */
export async function renewSubscription(
  acentaId: string,
  days: number,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  if (!Number.isInteger(days) || days < 1 || days > 3660) {
    throw new AppError("Eklenecek gün sayısı 1 ile 3660 arasında olmalıdır.", 422);
  }
  const subscription = await requireSubscription(acentaId);
  const now = new Date();
  const previous = { status: subscription.status, periodEnd: subscription.currentPeriodEnd };

  const stillRunning =
    subscription.status === "active" && subscription.currentPeriodEnd !== null && subscription.currentPeriodEnd > now;
  const base = stillRunning ? subscription.currentPeriodEnd! : now;

  if (subscription.status !== "active") {
    assertValidSubscriptionTransition(subscription.status, "active");
    subscription.status = "active";
    subscription.cancelledAt = null;
    subscription.cancelReason = null;
  }
  if (!stillRunning) subscription.currentPeriodStart = now;
  subscription.currentPeriodEnd = new Date(base.getTime() + days * DAY_MS);
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.renew",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: {
      days,
      fromStatus: previous.status,
      fromCurrentPeriodEnd: previous.periodEnd ? previous.periodEnd.toISOString() : null,
      toCurrentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
    },
  });

  return subscription;
}

/**
 * Sets the subscription's end date directly — any date, past included (an
 * admin correcting a record, or testing expiry). The status follows the date
 * so the record never contradicts itself while waiting for the hourly
 * expiry job:
 * - a trial keeps being a trial for a future date and expires for a past one;
 * - an active subscription expires for a past date;
 * - an expired or cancelled one is reinstated as active for a future date,
 *   and left as it is for a past one.
 */
export async function setEndDate(
  acentaId: string,
  endsAt: Date,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  const subscription = await requireSubscription(acentaId);
  const now = new Date();
  const isPast = endsAt.getTime() <= now.getTime();
  const before = {
    status: subscription.status,
    trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
  };

  if (subscription.status === "trial") {
    subscription.trialEndsAt = endsAt;
    if (isPast) subscription.status = "expired";
  } else {
    subscription.currentPeriodEnd = endsAt;
    if (!subscription.currentPeriodStart) subscription.currentPeriodStart = now;
    if (subscription.status === "active" && isPast) {
      subscription.status = "expired";
    } else if (subscription.status !== "active" && !isPast) {
      assertValidSubscriptionTransition(subscription.status, "active");
      subscription.status = "active";
      subscription.cancelledAt = null;
      subscription.cancelReason = null;
    }
  }
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.set_end_date",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: {
      fromStatus: before.status,
      toStatus: subscription.status,
      fromEndsAt: before.status === "trial" ? before.trialEndsAt : before.currentPeriodEnd,
      toEndsAt: endsAt.toISOString(),
    },
  });

  return subscription;
}

/** Gives a trial N more days, counted from its current end (or today if it
 * already ran out). */
export async function extendTrialBy(
  acentaId: string,
  days: number,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new AppError("Eklenecek gün sayısı 1 ile 365 arasında olmalıdır.", 422);
  }
  const subscription = await requireSubscription(acentaId);
  if (subscription.status !== "trial") {
    throw new AppError("Yalnızca deneme sürecindeki abonelikler uzatılabilir.", 409);
  }
  const now = new Date();
  const base = subscription.trialEndsAt && subscription.trialEndsAt > now ? subscription.trialEndsAt : now;
  return changeTrialEnd(acentaId, new Date(base.getTime() + days * DAY_MS), admin, reason);
}

export async function changeTrialEnd(
  acentaId: string,
  trialEndsAt: Date,
  admin: SuperAdmin,
  reason: string | null
): Promise<Subscription> {
  const subscription = await requireSubscription(acentaId);
  const previousTrialEnd = subscription.trialEndsAt;

  subscription.trialEndsAt = trialEndsAt;
  await subscription.save();

  await recordAuditLog({
    admin,
    action: "subscription.change_trial",
    targetType: "subscription",
    targetId: subscription.id,
    reason,
    changes: {
      fromTrialEndsAt: previousTrialEnd ? previousTrialEnd.toISOString() : null,
      toTrialEndsAt: trialEndsAt.toISOString(),
    },
  });

  return subscription;
}

/**
 * Flips trial/active subscriptions whose end date has passed to 'expired'.
 * A single bulk UPDATE scoped by status, so it's naturally idempotent — a
 * row already 'expired' no longer matches the WHERE clause on a re-run, so
 * running this repeatedly never re-touches (or re-logs) the same record.
 * Called at server boot and on an in-process interval (see server.ts), not
 * tied to any one admin page being opened.
 */
export async function refreshExpiredStatuses(): Promise<number> {
  const now = new Date();

  const [trialExpired] = await Subscription.update(
    { status: "expired" },
    { where: { status: "trial", trialEndsAt: { [Op.lt]: now } } }
  );
  const [periodExpired] = await Subscription.update(
    { status: "expired" },
    { where: { status: "active", currentPeriodEnd: { [Op.lt]: now } } }
  );

  return trialExpired + periodExpired;
}
