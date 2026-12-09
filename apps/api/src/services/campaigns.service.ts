import { Op, UniqueConstraintError } from "sequelize";
import { Agency, Campaign, CampaignTour, DiscountCode, DiscountUsage, Booking, Tour } from "../models";
import type { CampaignStatus, DiscountType } from "../models/campaign.model";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";
import { computeEffectiveStatus, normalizeCode, type CampaignEffectiveStatus } from "./discounts.service";
import { getEffectiveLimits } from "./subscriptions.service";

export interface CampaignInput {
  name: string;
  description: string | null;
  shortPromoText: string | null;
  bannerImageUrl: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minimumAmount: number | null;
  startAt: Date;
  endAt: Date;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  appliesToAllTours: boolean;
  requiresCode: boolean;
  showOnPublicSite: boolean;
  showOnHomepageBanner: boolean;
  showDiscountTagOnCards: boolean;
  priority: number;
  terms: string | null;
  tourIds: string[];
}

function validateCampaignInput(input: CampaignInput): void {
  if (!input.name.trim()) {
    throw new AppError("Kampanya adı zorunludur.", 422);
  }
  if (input.discountType !== "percentage" && input.discountType !== "fixed") {
    throw new AppError("Geçerli bir indirim türü seçiniz.", 422);
  }
  if (!Number.isFinite(input.discountValue) || input.discountValue <= 0) {
    throw new AppError("Geçerli bir indirim değeri giriniz.", 422);
  }
  if (input.discountType === "percentage" && input.discountValue > 100) {
    throw new AppError("Yüzde indirim 100'den büyük olamaz.", 422);
  }
  if (input.maxDiscountAmount !== null && (!Number.isFinite(input.maxDiscountAmount) || input.maxDiscountAmount < 0)) {
    throw new AppError("Geçerli bir indirim üst limiti giriniz.", 422);
  }
  if (input.minimumAmount !== null && (!Number.isFinite(input.minimumAmount) || input.minimumAmount < 0)) {
    throw new AppError("Geçerli bir minimum tutar giriniz.", 422);
  }
  if (Number.isNaN(input.startAt.getTime()) || Number.isNaN(input.endAt.getTime())) {
    throw new AppError("Geçerli başlangıç ve bitiş tarihleri giriniz.", 422);
  }
  if (input.endAt.getTime() < input.startAt.getTime()) {
    throw new AppError("Bitiş tarihi başlangıç tarihinden önce olamaz.", 422);
  }
  if (input.usageLimit !== null && (!Number.isInteger(input.usageLimit) || input.usageLimit < 1)) {
    throw new AppError("Geçerli bir toplam kullanım limiti giriniz.", 422);
  }
  if (input.perCustomerLimit !== null && (!Number.isInteger(input.perCustomerLimit) || input.perCustomerLimit < 1)) {
    throw new AppError("Geçerli bir müşteri başına kullanım limiti giriniz.", 422);
  }
  if (!input.appliesToAllTours && input.tourIds.length === 0) {
    throw new AppError("En az bir tur seçmelisiniz veya 'tüm turlara uygula' seçeneğini kullanmalısınız.", 422);
  }
}

async function assertToursBelongToAgency(acentaId: string, tourIds: string[]): Promise<void> {
  if (tourIds.length === 0) return;
  const count = await Tour.count({ where: { id: tourIds, acentaId } });
  if (count !== new Set(tourIds).size) {
    throw new AppError("Seçilen turlardan biri bulunamadı.", 422);
  }
}

function campaignFields(input: CampaignInput) {
  return {
    name: input.name.trim().slice(0, 150),
    description: input.description,
    shortPromoText: input.shortPromoText,
    bannerImageUrl: input.bannerImageUrl,
    discountType: input.discountType,
    discountValue: input.discountValue,
    maxDiscountAmount: input.maxDiscountAmount,
    minimumAmount: input.minimumAmount,
    startAt: input.startAt,
    endAt: input.endAt,
    usageLimit: input.usageLimit,
    perCustomerLimit: input.perCustomerLimit,
    appliesToAllTours: input.appliesToAllTours,
    requiresCode: input.requiresCode,
    showOnPublicSite: input.showOnPublicSite,
    showOnHomepageBanner: input.showOnHomepageBanner,
    showDiscountTagOnCards: input.showDiscountTagOnCards,
    priority: input.priority,
    terms: input.terms,
  };
}

export async function createCampaign(acentaId: string, input: CampaignInput): Promise<Campaign> {
  validateCampaignInput(input);
  await assertToursBelongToAgency(acentaId, input.appliesToAllTours ? [] : input.tourIds);

  return sequelize.transaction(async (transaction) => {
    // Same guard as tour creation: lock the agency row so two simultaneous
    // requests can't both pass the count and exceed the plan's limit.
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });
    const { maxCampaigns } = await getEffectiveLimits(acentaId);
    if (maxCampaigns !== null) {
      const current = await Campaign.count({ where: { acentaId }, transaction });
      if (current >= maxCampaigns) {
        throw new AppError(
          `Paket limitine ulaşıldı: en fazla ${maxCampaigns} kampanya oluşturabilirsiniz. Daha fazla kampanya için paketinizi yükseltin.`,
          403
        );
      }
    }
    const campaign = await Campaign.create({ acentaId, ...campaignFields(input) }, { transaction });
    if (!input.appliesToAllTours) {
      await CampaignTour.bulkCreate(
        input.tourIds.map((tourId) => ({ campaignId: campaign.id, tourId })),
        { transaction }
      );
    }
    return campaign;
  });
}

export async function updateCampaign(acentaId: string, campaignId: string, input: CampaignInput): Promise<Campaign | null> {
  const campaign = await Campaign.findOne({ where: { id: campaignId, acentaId } });
  if (!campaign) return null;

  validateCampaignInput(input);
  await assertToursBelongToAgency(acentaId, input.appliesToAllTours ? [] : input.tourIds);

  return sequelize.transaction(async (transaction) => {
    Object.assign(campaign, campaignFields(input));
    await campaign.save({ transaction });

    await CampaignTour.destroy({ where: { campaignId: campaign.id }, transaction });
    if (!input.appliesToAllTours) {
      await CampaignTour.bulkCreate(
        input.tourIds.map((tourId) => ({ campaignId: campaign.id, tourId })),
        { transaction }
      );
    }
    return campaign;
  });
}

const VALID_STATUSES: CampaignStatus[] = ["draft", "active", "paused", "archived"];

export async function setCampaignStatus(acentaId: string, campaignId: string, status: string): Promise<Campaign | null> {
  if (!VALID_STATUSES.includes(status as CampaignStatus)) {
    throw new AppError("Geçerli bir durum seçiniz.", 422);
  }
  const campaign = await Campaign.findOne({ where: { id: campaignId, acentaId } });
  if (!campaign) return null;
  campaign.status = status as CampaignStatus;
  await campaign.save();
  return campaign;
}

export interface CampaignListItem {
  campaign: Campaign;
  effectiveStatus: CampaignEffectiveStatus;
  tourCount: number;
  usageCount: number;
  attributedBookingCount: number;
  totalDiscountGiven: number;
}

export async function listCampaigns(acentaId: string): Promise<CampaignListItem[]> {
  const campaigns = await Campaign.findAll({ where: { acentaId }, order: [["createdAt", "DESC"]] });
  if (campaigns.length === 0) return [];
  const campaignIds = campaigns.map((c) => c.id);

  const [tourCountRows, usageRows, bookingRows, totalTourCount] = await Promise.all([
    CampaignTour.findAll({
      attributes: ["campaignId", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      where: { campaignId: campaignIds },
      group: ["campaignId"],
      raw: true,
    }) as unknown as Promise<{ campaignId: string; count: string }[]>,
    DiscountUsage.findAll({
      attributes: [
        "campaignId",
        [sequelize.literal(`COUNT(CASE WHEN status = 'applied' THEN 1 END)`), "usageCount"],
        [sequelize.literal(`SUM(CASE WHEN status = 'applied' THEN discount_amount ELSE 0 END)`), "totalDiscount"],
      ],
      where: { campaignId: campaignIds },
      group: ["campaignId"],
      raw: true,
    }) as unknown as Promise<{ campaignId: string; usageCount: string; totalDiscount: string | null }[]>,
    Booking.findAll({
      attributes: ["campaignId", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      where: { campaignId: campaignIds },
      group: ["campaignId"],
      raw: true,
    }) as unknown as Promise<{ campaignId: string; count: string }[]>,
    Tour.count({ where: { acentaId } }),
  ]);

  const tourCountMap = new Map(tourCountRows.map((r) => [r.campaignId, Number(r.count)]));
  const usageMap = new Map(usageRows.map((r) => [r.campaignId, r]));
  const bookingMap = new Map(bookingRows.map((r) => [r.campaignId, Number(r.count)]));

  return campaigns.map((campaign) => ({
    campaign,
    effectiveStatus: computeEffectiveStatus(campaign),
    tourCount: campaign.appliesToAllTours ? totalTourCount : tourCountMap.get(campaign.id) ?? 0,
    usageCount: Number(usageMap.get(campaign.id)?.usageCount ?? 0),
    attributedBookingCount: bookingMap.get(campaign.id) ?? 0,
    totalDiscountGiven: Number(usageMap.get(campaign.id)?.totalDiscount ?? 0),
  }));
}

export interface CampaignDetail {
  campaign: Campaign;
  effectiveStatus: CampaignEffectiveStatus;
  tourIds: string[];
  tours: { id: string; name: string; slug: string }[];
  codes: DiscountCode[];
  usageCount: number;
  usageHistory: (DiscountUsage & { booking?: Booking | null })[];
}

export async function getCampaignDetail(acentaId: string, campaignId: string): Promise<CampaignDetail | null> {
  const campaign = await Campaign.findOne({ where: { id: campaignId, acentaId } });
  if (!campaign) return null;

  const [campaignTours, codes, usageHistory, usageCount] = await Promise.all([
    CampaignTour.findAll({ where: { campaignId }, include: [{ model: Tour, as: "tour", attributes: ["id", "name", "slug"] }] }),
    DiscountCode.findAll({ where: { campaignId }, order: [["createdAt", "DESC"]] }),
    DiscountUsage.findAll({
      where: { campaignId },
      include: [{ model: Booking, as: "booking", attributes: ["id", "reference", "status", "totalPrice", "currency"] }],
      order: [["usedAt", "DESC"]],
      limit: 100,
    }),
    DiscountUsage.count({ where: { campaignId, status: "applied" } }),
  ]);

  const tours = campaignTours
    .map((ct) => (ct as unknown as { tour?: Tour }).tour)
    .filter((t): t is Tour => Boolean(t))
    .map((t) => ({ id: t.id, name: t.name, slug: t.slug }));

  return {
    campaign,
    effectiveStatus: computeEffectiveStatus(campaign),
    tourIds: campaignTours.map((ct) => ct.tourId),
    tours,
    codes,
    usageCount,
    usageHistory: usageHistory as unknown as (DiscountUsage & { booking?: Booking | null })[],
  };
}

export interface DiscountCodeInput {
  code: string;
  isActive: boolean;
  startAt: Date | null;
  endAt: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
}

function validateCodeInput(input: DiscountCodeInput): string {
  const normalized = normalizeCode(input.code);
  if (!normalized || normalized.length > 40) {
    throw new AppError("Geçerli bir kod giriniz (en fazla 40 karakter).", 422);
  }
  if (input.startAt && input.endAt && input.endAt.getTime() < input.startAt.getTime()) {
    throw new AppError("Kodun bitiş tarihi başlangıç tarihinden önce olamaz.", 422);
  }
  if (input.usageLimit !== null && (!Number.isInteger(input.usageLimit) || input.usageLimit < 1)) {
    throw new AppError("Geçerli bir kullanım limiti giriniz.", 422);
  }
  if (input.perCustomerLimit !== null && (!Number.isInteger(input.perCustomerLimit) || input.perCustomerLimit < 1)) {
    throw new AppError("Geçerli bir müşteri başına kullanım limiti giriniz.", 422);
  }
  return normalized;
}

export async function createDiscountCode(
  acentaId: string,
  campaignId: string,
  input: DiscountCodeInput
): Promise<DiscountCode | null> {
  const campaign = await Campaign.findOne({ where: { id: campaignId, acentaId } });
  if (!campaign) return null;
  const normalized = validateCodeInput(input);

  try {
    return await DiscountCode.create({
      acentaId,
      campaignId,
      code: normalized,
      isActive: input.isActive,
      startAt: input.startAt,
      endAt: input.endAt,
      usageLimit: input.usageLimit,
      perCustomerLimit: input.perCustomerLimit,
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new AppError("Bu kod zaten kullanılıyor.", 409);
    }
    throw err;
  }
}

export async function updateDiscountCode(
  acentaId: string,
  codeId: string,
  input: DiscountCodeInput
): Promise<DiscountCode | null> {
  const code = await DiscountCode.findOne({ where: { id: codeId, acentaId } });
  if (!code) return null;
  const normalized = validateCodeInput(input);

  code.code = normalized;
  code.isActive = input.isActive;
  code.startAt = input.startAt;
  code.endAt = input.endAt;
  code.usageLimit = input.usageLimit;
  code.perCustomerLimit = input.perCustomerLimit;

  try {
    await code.save();
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new AppError("Bu kod zaten kullanılıyor.", 409);
    }
    throw err;
  }
  return code;
}

export async function setDiscountCodeActive(acentaId: string, codeId: string, isActive: boolean): Promise<DiscountCode | null> {
  const code = await DiscountCode.findOne({ where: { id: codeId, acentaId } });
  if (!code) return null;
  code.isActive = isActive;
  await code.save();
  return code;
}

export interface TourDisplayDiscount {
  tourId: string;
  campaignId: string;
  campaignName: string;
  shortPromoText: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  endAt: string;
  /** true = "Kodla %X indirim" (not guaranteed without entering a code);
   * false = the discount applies automatically, price can be shown struck
   * through with confidence. */
  requiresCode: boolean;
}

/**
 * Resolves the one discount worth showing per tour — in a single pass over
 * a small, already-fetched campaign list, never one query per tour (the
 * tour listing page calls this exactly once for every tour on the page).
 * Prefers an auto-applicable campaign (guaranteed price) over a
 * code-required one at the same or lower priority.
 */
export async function resolveDisplayDiscountsForTours(
  acentaId: string,
  tourIds: string[]
): Promise<Map<string, TourDisplayDiscount>> {
  const result = new Map<string, TourDisplayDiscount>();
  if (tourIds.length === 0) return result;

  const now = new Date();
  const campaigns = await Campaign.findAll({
    where: {
      acentaId,
      status: "active",
      showOnPublicSite: true,
      showDiscountTagOnCards: true,
      startAt: { [Op.lte]: now },
      endAt: { [Op.gte]: now },
    },
    order: [
      ["priority", "DESC"],
      ["createdAt", "ASC"],
    ],
  });
  if (campaigns.length === 0) return result;

  const scopedCampaignIds = campaigns.filter((c) => !c.appliesToAllTours).map((c) => c.id);
  const links = scopedCampaignIds.length
    ? await CampaignTour.findAll({ where: { campaignId: scopedCampaignIds, tourId: tourIds } })
    : [];
  const tourSetByCampaign = new Map<string, Set<string>>();
  for (const link of links) {
    const set = tourSetByCampaign.get(link.campaignId) ?? new Set<string>();
    set.add(link.tourId);
    tourSetByCampaign.set(link.campaignId, set);
  }

  function isEligible(campaign: Campaign, tourId: string): boolean {
    return campaign.appliesToAllTours || (tourSetByCampaign.get(campaign.id)?.has(tourId) ?? false);
  }

  for (const tourId of tourIds) {
    const auto = campaigns.find((c) => !c.requiresCode && isEligible(c, tourId));
    const chosen = auto ?? campaigns.find((c) => c.requiresCode && isEligible(c, tourId));
    if (!chosen) continue;

    result.set(tourId, {
      tourId,
      campaignId: chosen.id,
      campaignName: chosen.name,
      shortPromoText: chosen.shortPromoText,
      discountType: chosen.discountType,
      discountValue: Number(chosen.discountValue),
      maxDiscountAmount: chosen.maxDiscountAmount !== null ? Number(chosen.maxDiscountAmount) : null,
      endAt: chosen.endAt.toISOString(),
      requiresCode: !auto,
    });
  }

  return result;
}

/** Public, tenant-scoped campaign listing for an agency's storefront —
 * only ever returns campaigns that are genuinely usable right now AND
 * flagged to be shown publicly. Never exposes a draft/paused/archived
 * campaign or one outside its own date window. */
export async function listPublicCampaigns(acentaId: string, onlyBanner: boolean): Promise<Campaign[]> {
  const now = new Date();
  const where: Record<string, unknown> = {
    acentaId,
    status: "active",
    showOnPublicSite: true,
    startAt: { [Op.lte]: now },
    endAt: { [Op.gte]: now },
  };
  if (onlyBanner) where.showOnHomepageBanner = true;

  return Campaign.findAll({ where, order: [["priority", "DESC"], ["createdAt", "DESC"]] });
}

export interface PublicCampaignView {
  campaign: Campaign;
  tours: { id: string; name: string; slug: string }[];
  /** Only ever populated for requiresCode campaigns — a campaign with no
   * code requirement has nothing to "reveal" here, it just applies. A
   * private/unlisted code (shared by email, etc.) simply isn't created
   * under a showOnPublicSite campaign if the agency wants it kept hidden. */
  publicCodes: string[];
}

export async function listPublicCampaignsWithDetails(acentaId: string, onlyBanner: boolean): Promise<PublicCampaignView[]> {
  const campaigns = await listPublicCampaigns(acentaId, onlyBanner);
  if (campaigns.length === 0) return [];
  const campaignIds = campaigns.map((c) => c.id);

  const [campaignTourRows, codeRows] = await Promise.all([
    CampaignTour.findAll({
      where: { campaignId: campaignIds },
      include: [{ model: Tour, as: "tour", attributes: ["id", "name", "slug"] }],
    }),
    DiscountCode.findAll({ where: { campaignId: campaignIds, isActive: true } }),
  ]);

  const toursByCampaign = new Map<string, { id: string; name: string; slug: string }[]>();
  for (const row of campaignTourRows) {
    const tour = (row as unknown as { tour?: Tour }).tour;
    if (!tour) continue;
    const list = toursByCampaign.get(row.campaignId) ?? [];
    list.push({ id: tour.id, name: tour.name, slug: tour.slug });
    toursByCampaign.set(row.campaignId, list);
  }
  const codesByCampaign = new Map<string, string[]>();
  for (const code of codeRows) {
    const list = codesByCampaign.get(code.campaignId) ?? [];
    list.push(code.code);
    codesByCampaign.set(code.campaignId, list);
  }

  return campaigns.map((campaign) => ({
    campaign,
    tours: campaign.appliesToAllTours ? [] : toursByCampaign.get(campaign.id) ?? [],
    publicCodes: campaign.requiresCode ? codesByCampaign.get(campaign.id) ?? [] : [],
  }));
}
