import { Op } from "sequelize";
import { Agency, BlogPost, Booking, Campaign, Subscription, Tour, User } from "../models";
import { isSubscriptionLapsed } from "../utils/subscription-lapse";
import type { AgencyStatus } from "../models/agency.model";
import type { SuperAdmin } from "../models/super-admin.model";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { isReservedSlug } from "../utils/reserved-slugs";
import { recordAuditLog } from "./audit-log.service";
import type { SubscriptionStatus } from "../models/subscription.model";
import { getEffectiveLimits } from "./subscriptions.service";
import { purgeAgencyData } from "./billing.service";
import { getStorageStatus, getStorageUsedBytes, type StorageStatus } from "./storage.service";

export interface UpdateAgencyProfileInput {
  name?: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  websiteUrl?: string;
}

const NULLABLE_FIELDS = [
  "logoUrl",
  "primaryColor",
  "secondaryColor",
  "description",
  "phone",
  "email",
  "address",
  "city",
  "instagramUrl",
  "facebookUrl",
  "websiteUrl",
] as const;

/**
 * Shared by registration (auto-generates a slug from the agency name) and
 * the onboarding wizard's slug step (validates/suggests for a user-chosen
 * slug) — one implementation of "what counts as an available slug".
 * `excludeAgencyId` lets an agency re-save its own current slug unchanged.
 */
export async function generateUniqueAgencySlug(
  baseName: string,
  excludeAgencyId?: string
): Promise<string> {
  let baseSlug = slugify(baseName) || "acenta";
  // Never hand out a slug from the demo namespace, however the name is spelled.
  if (isReservedSlug(baseSlug)) baseSlug = `acenta-${baseSlug}`;
  let slug = baseSlug;
  let suffix = 1;

  while (await isSlugTaken(slug, excludeAgencyId)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

export async function isSlugTaken(slug: string, excludeAgencyId?: string): Promise<boolean> {
  const existing = await Agency.findOne({ where: { slug } });
  if (!existing) return false;
  return existing.id !== excludeAgencyId;
}

export { isReservedSlug };

export async function updateAgencyProfile(
  acentaId: string,
  input: UpdateAgencyProfileInput
): Promise<Agency> {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  if (input.name !== undefined) {
    agency.name = input.name;
  }

  for (const field of NULLABLE_FIELDS) {
    if (input[field] !== undefined) {
      agency[field] = input[field] || null;
    }
  }

  await agency.save();
  return agency;
}

/**
 * Resolves an agency by its public storefront slug. Used by the agency
 * public website, and by every other public lookup (tours, departures,
 * public booking create/lookup) that needs to resolve an agency from a
 * slug — a suspended agency's public site, tours and booking flow all go
 * dark together by excluding it here, in the one place that decides what
 * "publicly reachable" means.
 */
export async function findPublicBySlug(slug: string): Promise<Agency | null> {
  const agency = await Agency.findOne({ where: { slug, status: "active" } });
  if (!agency) return null;
  // An agency whose subscription has run out has no public storefront or
  // booking flow until it renews — every public endpoint goes through here.
  return (await isAgencyLapsed(agency.id)) ? null : agency;
}

export async function isAgencyLapsed(acentaId: string): Promise<boolean> {
  const subscription = await Subscription.findOne({
    where: { acentaId },
    attributes: ["status", "trialEndsAt", "currentPeriodEnd"],
  });
  return isSubscriptionLapsed(subscription);
}

/** Lets the storefront tell "no such agency" from "temporarily closed" so it
 * can show a proper page for the latter instead of a 404. */
export async function getPublicSiteStatus(
  slug: string
): Promise<{ state: "available" | "unavailable" | "not_found"; agency: Agency | null }> {
  const agency = await Agency.findOne({ where: { slug, status: "active" } });
  if (!agency) return { state: "not_found", agency: null };
  return { state: (await isAgencyLapsed(agency.id)) ? "unavailable" : "available", agency };
}

export interface ListAgenciesFilters {
  search?: string;
  status?: AgencyStatus;
  subscriptionStatus?: SubscriptionStatus;
  packageId?: string;
  page: number;
  pageSize: number;
}

export async function listAgenciesForAdmin(filters: ListAgenciesFilters) {
  const where: Record<string, unknown> = {};
  if (filters.status) {
    where.status = filters.status;
  }
  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    where[Op.or as unknown as string] = [
      { name: { [Op.iLike]: term } },
      { slug: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
    ];
  }

  const subscriptionWhere: Record<string, unknown> = {};
  if (filters.subscriptionStatus) subscriptionWhere.status = filters.subscriptionStatus;
  if (filters.packageId) subscriptionWhere.packageId = filters.packageId;
  const filtersSubscription = Object.keys(subscriptionWhere).length > 0;

  const { rows, count } = await Agency.findAndCountAll({
    where,
    include: [
      {
        association: "subscription",
        required: filtersSubscription,
        where: filtersSubscription ? subscriptionWhere : undefined,
        include: [{ association: "package" }],
      },
    ],
    order: [["createdAt", "DESC"]],
    limit: filters.pageSize,
    offset: (filters.page - 1) * filters.pageSize,
  });

  return { items: rows, total: count };
}

export interface AgencyUsage {
  storageBytes: number;
  tourCount: number;
  userCount: number;
  campaignCount: number;
  blogPostCount: number;
  bookingCount: number;
  lastActivityAt: string | null;
}

/** Real counts from the database — no cached or estimated numbers. Kept to
 * four small indexed COUNT/MAX queries rather than loading full tables. */
export async function getAgencyUsage(acentaId: string): Promise<AgencyUsage> {
  const [tourCount, userCount, campaignCount, blogPostCount, bookingCount, lastTour, lastBooking, storageBytes] = await Promise.all([
    Tour.count({ where: { acentaId } }),
    User.count({ where: { acentaId, isActive: true } }),
    Campaign.count({ where: { acentaId } }),
    BlogPost.count({ where: { acentaId, scope: "agency" } }),
    Booking.count({ where: { acentaId } }),
    Tour.max("createdAt", { where: { acentaId } }) as Promise<Date | null>,
    Booking.max("createdAt", { where: { acentaId } }) as Promise<Date | null>,
    getStorageUsedBytes(acentaId),
  ]);

  const candidates = [lastTour, lastBooking].filter((d): d is Date => d !== null);
  const lastActivityAt =
    candidates.length > 0
      ? new Date(Math.max(...candidates.map((d) => d.getTime()))).toISOString()
      : null;

  return { storageBytes, tourCount, userCount, campaignCount, blogPostCount, bookingCount, lastActivityAt };
}

export async function getAgencyAdminDetail(acentaId: string) {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) return null;

  const [usage, limits, storage] = await Promise.all([getAgencyUsage(acentaId), getEffectiveLimits(acentaId), getStorageStatus(acentaId)]);
  return { agency, usage, limits, storage };
}

/** Platform-admin removal of an agency and all its data. Demands the
 * agency's exact name so it can't be a stray click, and writes the audit
 * entry first so the record survives the deletion. */
export async function deleteAgencyAsAdmin(acentaId: string, confirmName: string, admin: SuperAdmin): Promise<void> {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  if (confirmName.trim().toLowerCase() !== agency.name.trim().toLowerCase()) {
    throw new AppError("Acente adı eşleşmiyor. Silmeyi onaylamak için acente adını aynen yazın.", 422);
  }

  await recordAuditLog({
    admin,
    action: "agency.delete",
    targetType: "agency",
    targetId: agency.id,
    reason: null,
    changes: { agencyName: agency.name, agencySlug: agency.slug },
  });
  await purgeAgencyData(agency.id);
}

const MAX_STORAGE_QUOTA_MB = 10_000_000;

/** An agency's storage allowance as the platform team sees it (usage, limit, where the limit comes from). */
export async function getStorageStatusForAdmin(acentaId: string): Promise<StorageStatus> {
  return getStorageStatus(acentaId);
}

/** A platform admin's own allowance for one agency, in MB; null hands control back to the plan. */
export async function setAgencyStorageQuota(acentaId: string, quotaMb: number | null, admin: SuperAdmin, reason: string | null): Promise<void> {
  if (quotaMb !== null && (!Number.isInteger(quotaMb) || quotaMb < 0 || quotaMb > MAX_STORAGE_QUOTA_MB)) {
    throw new AppError("Depolama kotası, MB cinsinden 0 veya daha büyük bir tam sayı olmalıdır.", 422);
  }
  const agency = await Agency.findByPk(acentaId);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const before = agency.storageQuotaMb;
  agency.storageQuotaMb = quotaMb;
  await agency.save();

  await recordAuditLog({
    admin,
    action: "agency.set_storage_quota",
    targetType: "agency",
    targetId: agency.id,
    reason,
    changes: { beforeMb: before, afterMb: quotaMb },
  });
}

export async function suspendAgency(acentaId: string, reason: string, admin: SuperAdmin): Promise<Agency> {
  if (!reason.trim()) {
    throw new AppError("Askıya alma nedeni zorunludur.", 422);
  }

  const agency = await Agency.findByPk(acentaId);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  if (agency.status === "suspended") {
    throw new AppError("Acente zaten askıya alınmış.", 409);
  }

  agency.status = "suspended";
  agency.suspendedAt = new Date();
  agency.suspendedReason = reason.trim();
  await agency.save();

  await recordAuditLog({
    admin,
    action: "agency.suspend",
    targetType: "agency",
    targetId: agency.id,
    reason,
    changes: { agencyName: agency.name, agencySlug: agency.slug },
  });

  return agency;
}

export async function activateAgency(acentaId: string, admin: SuperAdmin): Promise<Agency> {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  if (agency.status === "active") {
    throw new AppError("Acente zaten aktif.", 409);
  }

  agency.status = "active";
  agency.suspendedAt = null;
  agency.suspendedReason = null;
  await agency.save();

  await recordAuditLog({
    admin,
    action: "agency.activate",
    targetType: "agency",
    targetId: agency.id,
    changes: { agencyName: agency.name, agencySlug: agency.slug },
  });

  return agency;
}
