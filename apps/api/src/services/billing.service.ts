import bcrypt from "bcryptjs";
import type { BillingOverviewDTO, BillingPlanRelation } from "@turventa/shared";
import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import { Agency, Package, Subscription, User } from "../models";
import { AppError } from "../utils/app-error";
import { grantedOfferOf, serializePackage, serializeSubscriptionOffer } from "../utils/serializers";
import { priceFor } from "../utils/offer-pricing";
import { getAgencyUsage } from "./agencies.service";
import { deleteStoredFile, formatMb, getStorageStatus, type StorageStatus } from "./storage.service";

const DAY_MS = 24 * 60 * 60 * 1000;

function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  return Math.max(0, Math.ceil((date.getTime() - Date.now()) / DAY_MS));
}

function spanDays(from: Date | null, to: Date | null): number | null {
  if (!from || !to) return null;
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY_MS));
}

function fitsLimit(limit: number | null, used: number): boolean {
  return limit === null || used <= limit;
}

/** Why an agency can't drop to `pkg` right now, or null if it can. Moving to a
 * smaller plan never deletes anything, so it's refused until usage fits. */
interface UsageSummary {
  tourCount: number;
  userCount: number;
  campaignCount: number;
  blogPostCount: number;
  storageBytes: number;
}

function downgradeBlocker(pkg: Package, usage: UsageSummary, storage: StorageStatus): string | null {
  // An allowance the platform team set for this agency stays whatever the plan.
  if (storage.source !== "agency" && pkg.maxStorageMb !== null && usage.storageBytes > pkg.maxStorageMb * 1024 * 1024) {
    return `${formatMb(usage.storageBytes)} dosya depoluyorsunuz; ${pkg.name} planı ${pkg.maxStorageMb} MB'a izin verir. Önce kullanmadığınız görselleri Medya Kütüphanesi'nden silin.`;
  }
  if (!fitsLimit(pkg.maxTours, usage.tourCount)) {
    return `${usage.tourCount} turunuz var; ${pkg.name} planı en fazla ${pkg.maxTours} tura izin verir. Önce ${usage.tourCount - (pkg.maxTours ?? 0)} tur kaldırın.`;
  }
  if (!fitsLimit(pkg.maxUsers, usage.userCount)) {
    return `${usage.userCount} aktif kullanıcınız var; ${pkg.name} planı en fazla ${pkg.maxUsers} kullanıcıya izin verir. Önce ${usage.userCount - (pkg.maxUsers ?? 0)} kullanıcıyı devre dışı bırakın.`;
  }
  if (!fitsLimit(pkg.maxCampaigns, usage.campaignCount)) {
    return `${usage.campaignCount} kampanyanız var; ${pkg.name} planı en fazla ${pkg.maxCampaigns} kampanyaya izin verir. Önce ${usage.campaignCount - (pkg.maxCampaigns ?? 0)} kampanyayı kaldırın.`;
  }
  // A plan without blog management keeps existing posts online; they are not a reason to refuse the move.
  if (pkg.features?.blog !== false && !fitsLimit(pkg.maxBlogPosts, usage.blogPostCount)) {
    return `${usage.blogPostCount} blog yazınız var; ${pkg.name} planı en fazla ${pkg.maxBlogPosts} yazıya izin verir. Önce ${usage.blogPostCount - (pkg.maxBlogPosts ?? 0)} yazıyı kaldırın.`;
  }
  return null;
}

/** Case-insensitive under both Turkish and English rules, so "ISPARTA" and
 * "Isparta" / "ısparta" all confirm the same agency name. */
function sameName(typed: string, actual: string): boolean {
  const a = typed.trim();
  const b = actual.trim();
  return a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr") || a.toLowerCase() === b.toLowerCase();
}

function relationOf(candidate: Package, current: Package | null): BillingPlanRelation {
  if (!current || candidate.id === current.id) return "current";
  return Number(candidate.monthlyPrice) > Number(current.monthlyPrice) ? "upgrade" : "downgrade";
}

export async function getBillingOverview(acentaId: string): Promise<BillingOverviewDTO> {
  const [subscription, packages, usage, storage] = await Promise.all([
    Subscription.findOne({ where: { acentaId }, include: [{ model: Package, as: "package" }] }),
    Package.findAll({ where: { isActive: true }, order: [["monthlyPrice", "ASC"]] }),
    getAgencyUsage(acentaId),
    getStorageStatus(acentaId),
  ]);

  const current = (subscription as (Subscription & { package?: Package }) | null)?.package ?? null;
  const usageSummary: UsageSummary = {
    tourCount: usage.tourCount,
    userCount: usage.userCount,
    campaignCount: usage.campaignCount,
    blogPostCount: usage.blogPostCount,
    storageBytes: usage.storageBytes,
  };

  // The current plan may have been retired since signup — still show it.
  const catalogue = current && !packages.some((pkg) => pkg.id === current.id) ? [...packages, current] : packages;
  catalogue.sort((a, b) => Number(a.monthlyPrice) - Number(b.monthlyPrice));

  const offer = subscription ? grantedOfferOf(subscription) : null;
  const plans = catalogue.map((pkg) => {
    const relation = relationOf(pkg, current);
    return {
      package: serializePackage(pkg),
      price: priceFor(Number(pkg.monthlyPrice), pkg.id, offer),
      listPrice: Number(pkg.monthlyPrice),
      relation,
      blockedReason: relation === "downgrade" ? downgradeBlocker(pkg, usageSummary, storage) : null,
    };
  });

  const nextPackage = current ? plans.find((plan) => plan.relation === "upgrade")?.package ?? null : null;

  const isTrial = subscription?.status === "trial";
  return {
    subscription: subscription
      ? {
          status: subscription.status,
          trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
          currentPeriodStart: subscription.currentPeriodStart?.toISOString() ?? null,
          currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
          daysRemaining: daysUntil(isTrial ? subscription.trialEndsAt : subscription.currentPeriodEnd),
          totalDays: isTrial
            ? spanDays(subscription.trialStartsAt, subscription.trialEndsAt)
            : spanDays(subscription.currentPeriodStart, subscription.currentPeriodEnd),
          offer: serializeSubscriptionOffer(subscription),
        }
      : null,
    currentPackage: current ? serializePackage(current) : null,
    usage: usageSummary,
    storage,
    plans,
    nextPackage,
    isTopPlan: Boolean(current) && nextPackage === null,
  };
}

/**
 * Self-service plan change by the agency's main manager. There's no payment
 * collection yet, so it follows the same rules as signup: moving a trial
 * onto a paid plan activates it for one month; an active subscription keeps
 * its current period (billing for the difference is settled with the
 * platform team). Subscriptions that already lapsed need an admin to renew
 * them, exactly as before — choosing a plan can't be a way to skip that.
 */
export async function changeOwnPlan(acentaId: string, packageId: string): Promise<void> {
  const target = await Package.findOne({ where: { id: packageId, isActive: true } });
  if (!target) {
    throw new AppError("Seçilen plan bulunamadı veya şu anda satışta değil.", 404);
  }

  await sequelize.transaction(async (transaction) => {
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });

    const subscription = await Subscription.findOne({
      where: { acentaId },
      include: [{ model: Package, as: "package" }],
      transaction,
    });
    const current = (subscription as (Subscription & { package?: Package }) | null)?.package ?? null;

    if (subscription && (subscription.status === "expired" || subscription.status === "cancelled")) {
      throw new AppError(
        "Aboneliğinizin süresi dolmuş. Planınızı yenilemek için lütfen Turventa ekibiyle iletişime geçin.",
        409
      );
    }
    if (current && current.id === target.id) {
      throw new AppError("Zaten bu plandasınız.", 409);
    }

    const usage = await getAgencyUsage(acentaId);
    const relation = relationOf(target, current);
    if (relation === "downgrade") {
      const blocker = downgradeBlocker(target, usage, await getStorageStatus(acentaId, transaction));
      if (blocker) throw new AppError(blocker, 409);
    }

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    if (!subscription) {
      await Subscription.create(
        { acentaId, packageId: target.id, status: "active", currentPeriodStart: now, currentPeriodEnd: periodEnd },
        { transaction }
      );
      return;
    }

    subscription.packageId = target.id;
    // A trial on the entry plan stays a trial when the agency merely picks
    // another cheap plan; paying for a bigger one starts the paid period.
    if (subscription.status === "trial" && relation === "upgrade") {
      subscription.status = "active";
      subscription.currentPeriodStart = now;
      subscription.currentPeriodEnd = periodEnd;
    }
    await subscription.save({ transaction });
  });
}

/**
 * Permanently removes the agency and everything it owns. The caller has
 * already proven who they are via the owner-only route; this additionally
 * demands their password and the agency's exact name, so a stray click or a
 * hijacked session can't wipe an account.
 *
 * Rows are deleted children-first in one transaction (several foreign keys
 * are plain RESTRICT, so a bare `DELETE FROM agencies` would fail) and the
 * whole thing rolls back if any step fails.
 */
export async function deleteAgencyAccount(
  acentaId: string,
  userId: string,
  input: { password: string; confirmName: string }
): Promise<void> {
  const [agency, user] = await Promise.all([Agency.findByPk(acentaId), User.findOne({ where: { id: userId, acentaId } })]);
  if (!agency || !user) {
    throw new AppError("Hesap bulunamadı.", 404);
  }
  if (!sameName(input.confirmName, agency.name)) {
    throw new AppError("Acente adı eşleşmiyor. Silmeyi onaylamak için acente adını aynen yazın.", 422);
  }
  if (!(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new AppError("Şifre hatalı.", 403);
  }

  await purgeAgencyData(acentaId);
}

/**
 * Permanently removes an agency and everything it owns, children first in one
 * transaction (several foreign keys are plain RESTRICT, so a bare
 * `DELETE FROM agencies` would fail). Rolls back entirely if any step fails.
 * Callers are responsible for authorisation — this does no checks of its own.
 */
export async function purgeAgencyData(acentaId: string): Promise<void> {
  const replacements = { id: acentaId };
  const steps = [
    `DELETE FROM discount_usages WHERE acenta_id = :id`,
    `DELETE FROM analytics_events WHERE acenta_id = :id`,
    `DELETE FROM notifications WHERE acenta_id = :id`,
    `DELETE FROM customer_tasks WHERE acenta_id = :id`,
    `DELETE FROM customer_activities WHERE acenta_id = :id`,
    `DELETE FROM favorite_tours WHERE acenta_id = :id`,
    `DELETE FROM tour_reviews WHERE acenta_id = :id`,
    `DELETE FROM booking_payments WHERE acenta_id = :id`,
    `DELETE FROM booking_status_history WHERE acenta_id = :id`,
    `DELETE FROM bookings WHERE acenta_id = :id`,
    `DELETE FROM campaign_tours WHERE campaign_id IN (SELECT id FROM campaigns WHERE acenta_id = :id)`,
    `DELETE FROM discount_codes WHERE acenta_id = :id`,
    `DELETE FROM campaigns WHERE acenta_id = :id`,
    `DELETE FROM tour_departures WHERE tour_id IN (SELECT id FROM tours WHERE acenta_id = :id)`,
    `DELETE FROM tours WHERE acenta_id = :id`,
    `DELETE FROM tour_categories WHERE acenta_id = :id`,
    `DELETE FROM customers WHERE acenta_id = :id`,
    `DELETE FROM blog_post_tags WHERE blog_post_id IN (SELECT id FROM blog_posts WHERE acenta_id = :id)`,
    `DELETE FROM blog_posts WHERE acenta_id = :id`,
    `DELETE FROM blog_categories WHERE acenta_id = :id`,
    `DELETE FROM blog_tags WHERE acenta_id = :id`,
    `DELETE FROM website_page_meta WHERE acenta_id = :id`,
    `DELETE FROM website_nav_items WHERE acenta_id = :id`,
    `DELETE FROM website_sections WHERE acenta_id = :id`,
    `DELETE FROM website_settings WHERE acenta_id = :id`,
    `DELETE FROM assets WHERE acenta_id = :id`,
    `DELETE FROM subscriptions WHERE acenta_id = :id`,
    `DELETE FROM plan_offers WHERE acenta_id = :id`,
    `DELETE FROM users WHERE acenta_id = :id`,
    `DELETE FROM agencies WHERE id = :id`,
  ];

  // The files of an agency that goes away go with it; the list is taken first because the rows are about to vanish.
  const files = (await sequelize.query("SELECT url FROM assets WHERE acenta_id = :id", { replacements, type: QueryTypes.SELECT })) as { url: string }[];

  await sequelize.transaction(async (transaction) => {
    for (const sql of steps) {
      await sequelize.query(sql, { replacements, transaction });
    }
  });

  await Promise.all(files.map((file) => deleteStoredFile(file.url)));
}
