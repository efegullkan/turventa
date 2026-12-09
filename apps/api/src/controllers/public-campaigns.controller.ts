import { Request, Response } from "express";
import * as campaignsService from "../services/campaigns.service";
import * as discountsService from "../services/discounts.service";
import { findPublicBySlug } from "../services/agencies.service";
import { Tour } from "../models";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { computeTotalPrice } from "../utils/money";

function serializeCampaignCard(view: campaignsService.PublicCampaignView) {
  const c = view.campaign;
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    shortPromoText: c.shortPromoText,
    bannerImageUrl: c.bannerImageUrl,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null,
    minimumAmount: c.minimumAmount !== null ? Number(c.minimumAmount) : null,
    endAt: c.endAt.toISOString(),
    appliesToAllTours: c.appliesToAllTours,
    requiresCode: c.requiresCode,
    terms: c.terms,
    tours: view.tours,
    publicCodes: view.publicCodes,
  };
}

export async function listPublic(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const campaigns = await campaignsService.listPublicCampaignsWithDetails(agency.id, false);
  sendSuccess(res, campaigns.map(serializeCampaignCard));
}

export async function listBanner(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const campaigns = await campaignsService.listPublicCampaignsWithDetails(agency.id, true);
  sendSuccess(res, campaigns.map(serializeCampaignCard));
}

const MAX_TOUR_IDS = 60;

/** Batched by design — the tour listing page calls this exactly once for
 * every tour on the page, never once per tour (see tours.controller.ts). */
export async function tourDiscounts(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const raw = typeof req.query.tourIds === "string" ? req.query.tourIds : "";
  const tourIds = raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, MAX_TOUR_IDS);

  const map = await campaignsService.resolveDisplayDiscountsForTours(agency.id, tourIds);
  sendSuccess(res, Array.from(map.values()));
}

interface PreviewBody {
  code?: unknown;
  departureId?: unknown;
  adultCount?: unknown;
  childCount?: unknown;
  adultPrice?: unknown;
  childPrice?: unknown;
}

/**
 * Non-committal preview for the "apply code" button on the tour detail
 * page — validates the code and computes what the discount *would* be, but
 * never locks a usage slot or writes anything. The real, race-safe
 * enforcement happens once at actual booking creation
 * (bookings.service.ts), which re-runs this same resolveAndLockDiscount
 * logic inside the booking's own transaction.
 */
export async function previewDiscount(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const tour = await Tour.findOne({ where: { slug: req.params.tourSlug, acentaId: agency.id, status: "published" } });
  if (!tour) throw new AppError("Tur bulunamadı.", 404);

  const body = (req.body ?? {}) as PreviewBody;
  if (!body.code || typeof body.code !== "string") {
    throw new AppError("Lütfen bir indirim kodu girin.", 422);
  }

  const adultCount = Number(body.adultCount) || 0;
  const childCount = Number(body.childCount) || 0;
  const adultPrice = Number(body.adultPrice);
  const childPrice = Number(body.childPrice);
  if (!Number.isFinite(adultPrice) || !Number.isFinite(childPrice) || adultCount < 1) {
    throw new AppError("Geçerli bir yolcu sayısı ve fiyat bilgisi gerekli.", 422);
  }
  const subtotal = computeTotalPrice(adultPrice, childPrice, adultCount, childCount);

  // Preview has no authenticated customer yet (this runs before the booking
  // form's final submit) — per-customer limit checks use a placeholder that
  // never matches a real customer id, so only campaign-wide limits are
  // meaningfully previewed here; the real, authoritative per-customer check
  // happens at booking time once the customer is known.
  const computation = await discountsService.resolveAndLockDiscount({
    acentaId: agency.id,
    tourId: tour.id,
    subtotal,
    customerId: "preview",
    code: body.code,
  });

  if (!computation) {
    throw new AppError("Geçersiz indirim kodu.", 422);
  }

  sendSuccess(res, {
    campaignId: computation.campaign.id,
    campaignName: computation.campaign.name,
    discountAmount: computation.discountAmount,
    amountBeforeDiscount: computation.amountBeforeDiscount,
    amountAfterDiscount: computation.amountAfterDiscount,
  });
}
