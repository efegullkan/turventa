import { Op, Transaction } from "sequelize";
import type { OfferPreviewDTO, PlanOfferDTO } from "@turventa/shared";
import { sequelize } from "../config/database";
import { Agency, Package, PlanOffer, Subscription } from "../models";
import type { OfferDiscountType } from "../models/plan-offer.model";
import type { SuperAdmin } from "../models/super-admin.model";
import { AppError } from "../utils/app-error";
import { addMonths, applyDiscount } from "../utils/offer-pricing";
import { recordAuditLog } from "./audit-log.service";

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,39}$/;

/** "anadolu 25" and "ANADOLU25" must be the same code; Turkish dotted/dotless i is folded away. */
export function normalizeCode(raw: string): string {
  return raw
    .trim()
    .replace(/ı/g, "I")
    .replace(/İ/g, "I")
    .toUpperCase()
    .replace(/\s+/g, "");
}

function serializeOffer(offer: PlanOffer & { package?: Package | null; agency?: Agency | null }): PlanOfferDTO {
  return {
    id: offer.id,
    code: offer.code,
    name: offer.name,
    packageId: offer.packageId,
    packageName: offer.package?.name ?? null,
    acentaId: offer.acentaId,
    agencyName: offer.agency?.name ?? null,
    discountType: offer.discountType,
    discountValue: offer.discountValue,
    durationMonths: offer.durationMonths,
    maxRedemptions: offer.maxRedemptions,
    redeemedCount: offer.redeemedCount,
    expiresAt: offer.expiresAt ? offer.expiresAt.toISOString() : null,
    isActive: offer.isActive,
    note: offer.note,
    createdAt: offer.createdAt.toISOString(),
  };
}

const OFFER_INCLUDE = [
  { model: Package, as: "package", attributes: ["id", "name"] },
  { model: Agency, as: "agency", attributes: ["id", "name"] },
];

function assertDiscount(discountType: unknown, discountValue: unknown): { type: OfferDiscountType; value: number } {
  if (discountType !== "percent" && discountType !== "fixed_price") {
    throw new AppError("İndirim türü yüzde veya sabit fiyat olmalıdır.", 422);
  }
  const value = Number(discountValue);
  if (!Number.isFinite(value)) {
    throw new AppError("İndirim değeri geçerli bir sayı olmalıdır.", 422);
  }
  if (discountType === "percent" && (value < 1 || value > 100)) {
    throw new AppError("Yüzde indirim 1 ile 100 arasında olmalıdır.", 422);
  }
  if (discountType === "fixed_price" && value < 0) {
    throw new AppError("Sabit fiyat negatif olamaz.", 422);
  }
  return { type: discountType, value: Math.round(value * 100) / 100 };
}

function optionalPositiveInt(value: unknown, label: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new AppError(`${label} 1 veya daha büyük bir tam sayı olmalıdır.`, 422);
  }
  return n;
}

function optionalDate(value: unknown, label: string): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${label} geçerli bir tarih olmalıdır.`, 422);
  }
  return date;
}

async function assertPackageExists(packageId: string | null): Promise<void> {
  if (packageId && !(await Package.findByPk(packageId))) {
    throw new AppError("Seçilen plan bulunamadı.", 404);
  }
}

// --- admin: manage offers --------------------------------------------------

export async function listOffers(): Promise<PlanOfferDTO[]> {
  const offers = await PlanOffer.findAll({ include: OFFER_INCLUDE, order: [["createdAt", "DESC"]] });
  return offers.map((offer) => serializeOffer(offer as never));
}

export interface CreateOfferInput {
  code?: unknown;
  name?: unknown;
  packageId?: unknown;
  discountType?: unknown;
  discountValue?: unknown;
  durationMonths?: unknown;
  maxRedemptions?: unknown;
  expiresAt?: unknown;
  note?: unknown;
}

export async function createOffer(input: CreateOfferInput, admin: SuperAdmin): Promise<PlanOfferDTO> {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) throw new AppError("Teklif için bir ad giriniz.", 422);
  const code = typeof input.code === "string" && input.code.trim() ? normalizeCode(input.code) : "";
  if (!CODE_PATTERN.test(code)) {
    throw new AppError("Kod 3–40 karakter olmalı; yalnızca harf, rakam, tire ve alt çizgi içerebilir.", 422);
  }
  if (await PlanOffer.findOne({ where: sequelize.where(sequelize.fn("UPPER", sequelize.col("code")), code) })) {
    throw new AppError("Bu kod zaten kullanılıyor.", 409);
  }
  const { type, value } = assertDiscount(input.discountType, input.discountValue);
  const packageId = typeof input.packageId === "string" && input.packageId ? input.packageId : null;
  await assertPackageExists(packageId);

  const offer = await PlanOffer.create({
    code,
    name,
    packageId,
    discountType: type,
    discountValue: value,
    durationMonths: optionalPositiveInt(input.durationMonths, "Süre"),
    maxRedemptions: optionalPositiveInt(input.maxRedemptions, "Kullanım limiti"),
    expiresAt: optionalDate(input.expiresAt, "Son kullanma tarihi"),
    note: typeof input.note === "string" && input.note.trim() ? input.note.trim() : null,
  });

  await recordAuditLog({
    admin,
    action: "offer.create",
    targetType: "offer",
    targetId: offer.id,
    changes: { code, name, discountType: type, discountValue: value, packageId },
  });
  return serializeOffer(offer);
}

/** Only what is safe to change after the fact. Agencies that already took the
 * offer keep the price they were given — that lives on their subscription. */
export async function updateOffer(id: string, input: Record<string, unknown>, admin: SuperAdmin): Promise<PlanOfferDTO> {
  const offer = await PlanOffer.findByPk(id, { include: OFFER_INCLUDE });
  if (!offer) throw new AppError("Teklif bulunamadı.", 404);

  const changes: Record<string, unknown> = {};
  if (typeof input.isActive === "boolean" && input.isActive !== offer.isActive) {
    changes.isActive = { from: offer.isActive, to: input.isActive };
    offer.isActive = input.isActive;
  }
  if ("maxRedemptions" in input) {
    const next = optionalPositiveInt(input.maxRedemptions, "Kullanım limiti");
    changes.maxRedemptions = { from: offer.maxRedemptions, to: next };
    offer.maxRedemptions = next;
  }
  if ("expiresAt" in input) {
    const next = optionalDate(input.expiresAt, "Son kullanma tarihi");
    changes.expiresAt = { from: offer.expiresAt?.toISOString() ?? null, to: next?.toISOString() ?? null };
    offer.expiresAt = next;
  }
  if (typeof input.note === "string") {
    offer.note = input.note.trim() || null;
  }
  if (typeof input.name === "string" && input.name.trim()) {
    offer.name = input.name.trim();
  }
  await offer.save();

  await recordAuditLog({ admin, action: "offer.update", targetType: "offer", targetId: offer.id, changes });
  return serializeOffer(offer as never);
}

// --- validating and taking an offer ----------------------------------------

/** Why this offer can't be taken right now, or null if it can. `acentaId` is
 * the agency taking it (absent while signing up). */
function unusableReason(offer: PlanOffer, acentaId: string | null, now: Date): string | null {
  if (!offer.isActive) return "Bu teklif artık geçerli değil.";
  if (offer.expiresAt && offer.expiresAt.getTime() <= now.getTime()) return "Bu teklifin süresi dolmuş.";
  if (offer.maxRedemptions !== null && offer.redeemedCount >= offer.maxRedemptions) {
    return "Bu teklifin kullanım hakkı dolmuş.";
  }
  if (offer.acentaId && offer.acentaId !== acentaId) return "Bu teklif size tanımlı değil.";
  return null;
}

async function findByCode(code: string, transaction?: Transaction): Promise<PlanOffer> {
  const normalized = normalizeCode(code);
  const offer = normalized
    ? await PlanOffer.findOne({
        where: { code: { [Op.ne]: null }, [Op.and]: [sequelize.where(sequelize.fn("UPPER", sequelize.col("code")), normalized)] },
        transaction,
        lock: transaction ? transaction.LOCK.UPDATE : undefined,
      })
    : null;
  // One message for "no such code" and "not yours" so codes can't be probed.
  if (!offer) throw new AppError("Teklif kodu geçerli değil.", 404);
  return offer;
}

/** What a code would give, shown before the customer commits to anything. */
export async function previewOffer(code: string, acentaId: string | null): Promise<OfferPreviewDTO> {
  const offer = await findByCode(code);
  const reason = unusableReason(offer, acentaId, new Date());
  if (reason) throw new AppError(reason, offer.acentaId && offer.acentaId !== acentaId ? 404 : 409);

  const packages = await Package.findAll({
    where: { isActive: true, ...(offer.packageId ? { id: offer.packageId } : {}) },
    order: [["monthlyPrice", "ASC"]],
  });
  return {
    code: offer.code ?? "",
    name: offer.name,
    discountType: offer.discountType,
    discountValue: offer.discountValue,
    durationMonths: offer.durationMonths,
    packageId: offer.packageId,
    prices: packages.map((pkg) => ({
      packageId: pkg.id,
      packageName: pkg.name,
      listPrice: Number(pkg.monthlyPrice),
      price: applyDiscount(Number(pkg.monthlyPrice), offer.discountType, offer.discountValue),
    })),
  };
}

/** Copies the offer onto the subscription. A trial only starts paying once it
 * ends, so a duration counts from then, not from today. */
function stamp(subscription: Subscription, offer: PlanOffer, now: Date): void {
  const base =
    subscription.status === "trial" && subscription.trialEndsAt && subscription.trialEndsAt.getTime() > now.getTime()
      ? subscription.trialEndsAt
      : now;
  subscription.offerId = offer.id;
  subscription.offerName = offer.name;
  subscription.offerDiscountType = offer.discountType;
  subscription.offerDiscountValue = offer.discountValue;
  subscription.offerPackageId = offer.packageId;
  subscription.offerEndsAt = offer.durationMonths ? addMonths(base, offer.durationMonths) : null;
}

/**
 * Takes a code for an agency: re-checks everything under a row lock (two
 * agencies racing for the last redemption can't both win), counts the use,
 * and stamps the price on the subscription. A code already held by this
 * agency isn't counted twice.
 */
export async function redeemCode(acentaId: string, code: string, outerTransaction?: Transaction): Promise<void> {
  const run = async (transaction: Transaction) => {
    const offer = await findByCode(code, transaction);
    const subscription = await Subscription.findOne({ where: { acentaId }, transaction, lock: transaction.LOCK.UPDATE });
    if (!subscription) throw new AppError("Önce bir plan seçmelisiniz.", 409);
    if (subscription.offerId === offer.id) {
      throw new AppError("Bu teklif zaten hesabınızda tanımlı.", 409);
    }
    const reason = unusableReason(offer, acentaId, new Date());
    if (reason) throw new AppError(reason, 409);

    offer.redeemedCount += 1;
    await offer.save({ transaction });
    stamp(subscription, offer, new Date());
    await subscription.save({ transaction });
  };
  if (outerTransaction) await run(outerTransaction);
  else await sequelize.transaction(run);
}

// --- admin: a private price for one agency ---------------------------------

export interface AgencyOfferInput {
  name?: unknown;
  packageId?: unknown;
  discountType?: unknown;
  discountValue?: unknown;
  durationMonths?: unknown;
  note?: unknown;
}

/** Gives one agency a special price directly — no code, nothing to hand out. */
export async function setAgencyOffer(acentaId: string, input: AgencyOfferInput, admin: SuperAdmin): Promise<void> {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);
  const { type, value } = assertDiscount(input.discountType, input.discountValue);
  const packageId = typeof input.packageId === "string" && input.packageId ? input.packageId : null;
  await assertPackageExists(packageId);
  const name = typeof input.name === "string" && input.name.trim() ? input.name.trim() : "Özel fiyat";

  await sequelize.transaction(async (transaction) => {
    const subscription = await Subscription.findOne({ where: { acentaId }, transaction, lock: transaction.LOCK.UPDATE });
    if (!subscription) throw new AppError("Bu acentenin aboneliği yok; önce bir plan atayın.", 409);

    const offer = await PlanOffer.create(
      {
        name,
        acentaId,
        packageId,
        discountType: type,
        discountValue: value,
        durationMonths: optionalPositiveInt(input.durationMonths, "Süre"),
        maxRedemptions: 1,
        redeemedCount: 1,
        note: typeof input.note === "string" && input.note.trim() ? input.note.trim() : null,
      },
      { transaction }
    );
    stamp(subscription, offer, new Date());
    await subscription.save({ transaction });
    await recordAuditLog({
      admin,
      action: "subscription.set_offer",
      targetType: "subscription",
      targetId: subscription.id,
      changes: { name, discountType: type, discountValue: value, packageId, durationMonths: offer.durationMonths },
    });
  });
}

export async function clearAgencyOffer(acentaId: string, admin: SuperAdmin): Promise<void> {
  const subscription = await Subscription.findOne({ where: { acentaId } });
  if (!subscription) throw new AppError("Bu acentenin aboneliği yok.", 404);
  if (!subscription.offerId && !subscription.offerName) {
    throw new AppError("Bu acentede tanımlı bir özel fiyat yok.", 409);
  }
  const before = { name: subscription.offerName, discountType: subscription.offerDiscountType, discountValue: subscription.offerDiscountValue };
  subscription.offerId = null;
  subscription.offerName = null;
  subscription.offerDiscountType = null;
  subscription.offerDiscountValue = null;
  subscription.offerPackageId = null;
  subscription.offerEndsAt = null;
  await subscription.save();
  await recordAuditLog({
    admin,
    action: "subscription.clear_offer",
    targetType: "subscription",
    targetId: subscription.id,
    changes: before,
  });
}

/** Signup check, before any account exists: the code must be good and, if it is
 * tied to one plan, that must be the plan being signed up for. */
export async function assertCodeUsableForSignup(code: string, packageId: string | null): Promise<void> {
  const preview = await previewOffer(code, null);
  if (preview.packageId && preview.packageId !== packageId) {
    const name = preview.prices[0]?.packageName ?? "belirli bir";
    throw new AppError(`Bu kod yalnızca ${name} planında geçerli. Lütfen o planı seçin.`, 409);
  }
}
