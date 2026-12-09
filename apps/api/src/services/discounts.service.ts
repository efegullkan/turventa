import { Op, Transaction } from "sequelize";
import { Campaign, CampaignTour, DiscountCode, DiscountUsage } from "../models";
import { AppError } from "../utils/app-error";
import { toMinorUnits, fromMinorUnits } from "../utils/money";

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export type CampaignEffectiveStatus = "draft" | "scheduled" | "active" | "expired" | "paused" | "archived";

/**
 * The single place "is this campaign actually usable right now" gets
 * decided — combines the agency's own draft/active/paused/archived toggle
 * with the start/end window. Both the dashboard list's status badge and the
 * booking-time validation call this, so they can never disagree.
 */
export function computeEffectiveStatus(campaign: Campaign, now: Date = new Date()): CampaignEffectiveStatus {
  if (campaign.status === "draft") return "draft";
  if (campaign.status === "paused") return "paused";
  if (campaign.status === "archived") return "archived";
  if (now.getTime() < campaign.startAt.getTime()) return "scheduled";
  if (now.getTime() > campaign.endAt.getTime()) return "expired";
  return "active";
}

export function isCampaignUsable(campaign: Campaign, now: Date = new Date()): boolean {
  return computeEffectiveStatus(campaign, now) === "active";
}

/** Percentage/fixed, capped at the max discount (if set) and never allowed
 * to exceed the subtotal or go negative. Computed in integer minor units so
 * percentage math never drifts a kuruş off. */
export function computeDiscountAmount(campaign: Campaign, subtotal: number): number {
  let discount: number;
  if (campaign.discountType === "percentage") {
    const subtotalMinor = toMinorUnits(subtotal);
    const discountMinor = Math.round((subtotalMinor * Number(campaign.discountValue)) / 100);
    discount = fromMinorUnits(discountMinor);
    if (campaign.maxDiscountAmount !== null) {
      discount = Math.min(discount, Number(campaign.maxDiscountAmount));
    }
  } else {
    discount = Number(campaign.discountValue);
  }
  discount = Math.min(discount, subtotal);
  discount = Math.max(0, discount);
  return fromMinorUnits(Math.round(discount * 100));
}

/**
 * With a transaction, locks the row (SELECT ... FOR UPDATE) so concurrent
 * booking attempts against the same campaign serialize instead of both
 * reading a stale usage count — the same pattern tour-departures.service.ts
 * uses for capacity. Without one (the public "preview this code" endpoint,
 * which never reserves anything), it's a plain read.
 */
export async function lockCampaignForUsage(campaignId: string, transaction?: Transaction): Promise<Campaign | null> {
  if (!transaction) return Campaign.findOne({ where: { id: campaignId } });
  return Campaign.findOne({ where: { id: campaignId }, transaction, lock: transaction.LOCK.UPDATE });
}

async function assertUnderCampaignLimits(
  campaign: Campaign,
  customerId: string,
  transaction?: Transaction
): Promise<void> {
  if (campaign.usageLimit !== null) {
    const count = await DiscountUsage.count({ where: { campaignId: campaign.id, status: "applied" }, transaction });
    if (count >= campaign.usageLimit) {
      throw new AppError("Bu kampanyanın kullanım limiti dolmuştur.", 409);
    }
  }
  if (campaign.perCustomerLimit !== null) {
    const count = await DiscountUsage.count({
      where: { campaignId: campaign.id, customerId, status: "applied" },
      transaction,
    });
    if (count >= campaign.perCustomerLimit) {
      throw new AppError("Bu kampanyayı daha önce kullandınız.", 409);
    }
  }
}

async function assertUnderCodeLimits(code: DiscountCode, customerId: string, transaction?: Transaction): Promise<void> {
  if (code.usageLimit !== null) {
    const count = await DiscountUsage.count({ where: { discountCodeId: code.id, status: "applied" }, transaction });
    if (count >= code.usageLimit) {
      throw new AppError("Bu indirim kodunun kullanım limiti dolmuştur.", 409);
    }
  }
  if (code.perCustomerLimit !== null) {
    const count = await DiscountUsage.count({
      where: { discountCodeId: code.id, customerId, status: "applied" },
      transaction,
    });
    if (count >= code.perCustomerLimit) {
      throw new AppError("Bu indirim kodunu daha önce kullandınız.", 409);
    }
  }
}

export interface DiscountComputation {
  campaign: Campaign;
  discountCode: DiscountCode | null;
  discountAmount: number;
  amountBeforeDiscount: number;
  amountAfterDiscount: number;
}

export interface ResolveDiscountInput {
  acentaId: string;
  tourId: string;
  subtotal: number;
  customerId: string;
  /** Explicit, user-entered code — takes precedence over any auto-applicable campaign. */
  code?: string | null;
  /** The auto-applicable campaign resolved for display (no code entered) — only
   * used when `code` is absent, and still fully re-validated here. */
  campaignId?: string | null;
}

/**
 * The one function every discount-applying code path calls — public booking
 * creation and (if ever added) a dashboard-side manual discount entry alike.
 * Runs inside the caller's transaction: the campaign row is locked first, so
 * two requests racing for the last usage slot serialize instead of both
 * reading a stale count. Throws a user-facing AppError for every rejection
 * reason the spec calls out; returns null only when no discount was
 * requested at all.
 */
export async function resolveAndLockDiscount(
  input: ResolveDiscountInput,
  transaction?: Transaction
): Promise<DiscountComputation | null> {
  let campaign: Campaign | null = null;
  let discountCode: DiscountCode | null = null;

  if (input.code) {
    const normalized = normalizeCode(input.code);
    discountCode = await DiscountCode.findOne({ where: { acentaId: input.acentaId, code: normalized } });
    if (!discountCode) {
      throw new AppError("Geçersiz indirim kodu.", 422);
    }
    if (!discountCode.isActive) {
      throw new AppError("Bu indirim kodu artık aktif değil.", 422);
    }
    const now = new Date();
    if (discountCode.startAt && now.getTime() < discountCode.startAt.getTime()) {
      throw new AppError("Bu indirim kodunun geçerlilik tarihi henüz başlamadı.", 422);
    }
    if (discountCode.endAt && now.getTime() > discountCode.endAt.getTime()) {
      throw new AppError("Bu indirim kodunun süresi dolmuş.", 422);
    }

    campaign = await lockCampaignForUsage(discountCode.campaignId, transaction);
    if (!campaign || campaign.acentaId !== input.acentaId) {
      throw new AppError("Geçersiz indirim kodu.", 422);
    }
  } else if (input.campaignId) {
    campaign = await lockCampaignForUsage(input.campaignId, transaction);
    // A forged/stale auto-campaign id just means "no discount applies" —
    // never an error, since the client didn't explicitly ask for this one.
    if (!campaign || campaign.acentaId !== input.acentaId) return null;
  } else {
    return null;
  }

  // An explicit code is a user action that deserves an explicit error when
  // it can't be used (wrong campaign state, limit reached, tour not
  // eligible, below minimum). An auto-applied campaign is an invisible
  // background convenience — if it turns out not to apply after all (it
  // expired a second ago, its limit just filled up, whatever), the booking
  // must still go through at full price, not fail. isExplicitCode is what
  // decides which behavior applies below.
  const isExplicitCode = Boolean(discountCode);

  try {
    if (!isCampaignUsable(campaign)) {
      throw new AppError("Bu kampanya şu anda geçerli değil.", 422);
    }
    if (campaign.requiresCode && !discountCode) {
      throw new AppError("Bu kampanya için bir indirim kodu girilmesi gerekiyor.", 422);
    }

    if (!campaign.appliesToAllTours) {
      const link = await CampaignTour.findOne({
        where: { campaignId: campaign.id, tourId: input.tourId },
        transaction,
      });
      if (!link) {
        throw new AppError("Bu kampanya seçilen tur için geçerli değil.", 422);
      }
    }

    if (campaign.minimumAmount !== null && input.subtotal < Number(campaign.minimumAmount)) {
      throw new AppError(
        `Bu kampanyadan faydalanmak için rezervasyon tutarı en az ${campaign.minimumAmount} olmalıdır.`,
        422
      );
    }

    await assertUnderCampaignLimits(campaign, input.customerId, transaction);
    if (discountCode) {
      await assertUnderCodeLimits(discountCode, input.customerId, transaction);
    }
  } catch (err) {
    if (!isExplicitCode && err instanceof AppError) return null;
    throw err;
  }

  const discountAmount = computeDiscountAmount(campaign, input.subtotal);
  const amountAfterDiscount = fromMinorUnits(toMinorUnits(input.subtotal) - toMinorUnits(discountAmount));

  return { campaign, discountCode, discountAmount, amountBeforeDiscount: input.subtotal, amountAfterDiscount };
}

interface RecordUsageInput {
  acentaId: string;
  campaignId: string;
  discountCodeId: string | null;
  bookingId: string;
  customerId: string | null;
  amountBeforeDiscount: number;
  discountAmount: number;
  amountAfterDiscount: number;
}

export async function recordDiscountUsage(input: RecordUsageInput, transaction: Transaction): Promise<DiscountUsage> {
  return DiscountUsage.create(
    {
      acentaId: input.acentaId,
      campaignId: input.campaignId,
      discountCodeId: input.discountCodeId,
      bookingId: input.bookingId,
      customerId: input.customerId,
      amountBeforeDiscount: input.amountBeforeDiscount,
      discountAmount: input.discountAmount,
      amountAfterDiscount: input.amountAfterDiscount,
      status: "applied",
      usedAt: new Date(),
    },
    { transaction }
  );
}

/** Cancelling a booking frees its usage slot back up immediately — the same
 * "cancelled bookings release what they held" rule this codebase already
 * applies to departure capacity (see tour-departures.service.ts). */
export async function reverseDiscountUsageForBooking(bookingId: string, transaction: Transaction): Promise<void> {
  const usage = await DiscountUsage.findOne({ where: { bookingId, status: "applied" }, transaction });
  if (!usage) return;
  usage.status = "reversed";
  usage.reversedAt = new Date();
  await usage.save({ transaction });
}

/**
 * The mirror of reverseDiscountUsageForBooking, for the one reinstatement
 * path (cancelled -> confirmed). Re-validates every limit exactly as a
 * brand-new usage would — the slot this booking held may have been taken by
 * someone else while it sat cancelled — and throws rather than silently
 * reinstating past a limit.
 */
export async function reinstateDiscountUsageForBooking(bookingId: string, transaction: Transaction): Promise<void> {
  const usage = await DiscountUsage.findOne({ where: { bookingId, status: "reversed" }, transaction });
  if (!usage) return;

  const campaign = await lockCampaignForUsage(usage.campaignId, transaction);
  if (campaign) {
    if (campaign.usageLimit !== null) {
      const count = await DiscountUsage.count({ where: { campaignId: campaign.id, status: "applied" }, transaction });
      if (count >= campaign.usageLimit) {
        throw new AppError("Bu rezervasyon tekrar onaylanamaz: kampanyanın kullanım limiti doldu.", 409);
      }
    }
    if (campaign.perCustomerLimit !== null && usage.customerId) {
      const count = await DiscountUsage.count({
        where: { campaignId: campaign.id, customerId: usage.customerId, status: "applied" },
        transaction,
      });
      if (count >= campaign.perCustomerLimit) {
        throw new AppError("Bu rezervasyon tekrar onaylanamaz: müşteri kampanya kullanım limitine ulaştı.", 409);
      }
    }
  }

  if (usage.discountCodeId) {
    const code = await DiscountCode.findOne({ where: { id: usage.discountCodeId }, transaction });
    if (code) {
      if (code.usageLimit !== null) {
        const count = await DiscountUsage.count({ where: { discountCodeId: code.id, status: "applied" }, transaction });
        if (count >= code.usageLimit) {
          throw new AppError("Bu rezervasyon tekrar onaylanamaz: indirim kodunun kullanım limiti doldu.", 409);
        }
      }
      if (code.perCustomerLimit !== null && usage.customerId) {
        const count = await DiscountUsage.count({
          where: { discountCodeId: code.id, customerId: usage.customerId, status: "applied" },
          transaction,
        });
        if (count >= code.perCustomerLimit) {
          throw new AppError("Bu rezervasyon tekrar onaylanamaz: müşteri bu kod için kullanım limitine ulaştı.", 409);
        }
      }
    }
  }

  usage.status = "applied";
  usage.reversedAt = null;
  await usage.save({ transaction });
}

/**
 * Picks the campaign that would silently apply at booking time when the
 * customer hasn't entered a code — the exact same candidate the public site
 * displays as "active discount" on a tour card/detail page (see
 * tours.controller.ts / the public campaigns endpoints), so what's shown and
 * what's applied can never disagree. Never returns a code-required campaign.
 */
export async function findAutoApplicableCampaignForTour(acentaId: string, tourId: string): Promise<Campaign | null> {
  const now = new Date();
  const candidates = await Campaign.findAll({
    where: {
      acentaId,
      status: "active",
      requiresCode: false,
      showOnPublicSite: true,
      startAt: { [Op.lte]: now },
      endAt: { [Op.gte]: now },
    },
    order: [
      ["priority", "DESC"],
      ["createdAt", "ASC"],
    ],
  });

  for (const campaign of candidates) {
    if (campaign.appliesToAllTours) return campaign;
    const link = await CampaignTour.findOne({ where: { campaignId: campaign.id, tourId } });
    if (link) return campaign;
  }
  return null;
}
