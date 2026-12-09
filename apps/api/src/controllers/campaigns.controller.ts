import { Request, Response } from "express";
import * as campaignsService from "../services/campaigns.service";
import * as analyticsService from "../services/analytics.service";
import { resolveReportRange, type ReportPeriod } from "../services/reports.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import type { DiscountType } from "../models/campaign.model";

function parseDate(value: unknown, fieldLabel: string): Date {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`Geçerli bir ${fieldLabel} giriniz.`, 422);
  }
  return date;
}

function parseOptionalDate(value: unknown): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new AppError("Geçerli bir tarih giriniz.", 422);
  }
  return date;
}

function parseOptionalInt(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.floor(n) : null;
}

function parseCampaignInput(body: Record<string, unknown>): campaignsService.CampaignInput {
  return {
    name: String(body.name ?? ""),
    description: body.description ? String(body.description) : null,
    shortPromoText: body.shortPromoText ? String(body.shortPromoText) : null,
    bannerImageUrl: body.bannerImageUrl ? String(body.bannerImageUrl) : null,
    discountType: (body.discountType === "fixed" ? "fixed" : "percentage") as DiscountType,
    discountValue: Number(body.discountValue),
    maxDiscountAmount: parseOptionalInt(body.maxDiscountAmount) !== null ? Number(body.maxDiscountAmount) : null,
    minimumAmount: body.minimumAmount !== undefined && body.minimumAmount !== null && body.minimumAmount !== "" ? Number(body.minimumAmount) : null,
    startAt: parseDate(body.startAt, "başlangıç tarihi"),
    endAt: parseDate(body.endAt, "bitiş tarihi"),
    usageLimit: parseOptionalInt(body.usageLimit),
    perCustomerLimit: parseOptionalInt(body.perCustomerLimit),
    appliesToAllTours: Boolean(body.appliesToAllTours),
    requiresCode: Boolean(body.requiresCode),
    showOnPublicSite: body.showOnPublicSite !== undefined ? Boolean(body.showOnPublicSite) : true,
    showOnHomepageBanner: Boolean(body.showOnHomepageBanner),
    showDiscountTagOnCards: body.showDiscountTagOnCards !== undefined ? Boolean(body.showDiscountTagOnCards) : true,
    priority: Number.isFinite(Number(body.priority)) ? Math.floor(Number(body.priority)) : 0,
    terms: body.terms ? String(body.terms) : null,
    tourIds: Array.isArray(body.tourIds) ? body.tourIds.filter((id): id is string => typeof id === "string") : [],
  };
}

function serializeCampaign(campaign: Awaited<ReturnType<typeof campaignsService.listCampaigns>>[number]) {
  const c = campaign.campaign;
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
    startAt: c.startAt.toISOString(),
    endAt: c.endAt.toISOString(),
    usageLimit: c.usageLimit,
    perCustomerLimit: c.perCustomerLimit,
    appliesToAllTours: c.appliesToAllTours,
    requiresCode: c.requiresCode,
    showOnPublicSite: c.showOnPublicSite,
    showOnHomepageBanner: c.showOnHomepageBanner,
    showDiscountTagOnCards: c.showDiscountTagOnCards,
    priority: c.priority,
    terms: c.terms,
    status: c.status,
    effectiveStatus: campaign.effectiveStatus,
    tourCount: campaign.tourCount,
    usageCount: campaign.usageCount,
    attributedBookingCount: campaign.attributedBookingCount,
    totalDiscountGiven: Number(campaign.totalDiscountGiven),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const campaigns = await campaignsService.listCampaigns(req.auth!.acentaId);
  sendSuccess(res, campaigns.map(serializeCampaign));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseCampaignInput(req.body ?? {});
  const campaign = await campaignsService.createCampaign(req.auth!.acentaId, input);
  sendSuccess(res, serializeCampaign((await campaignsService.listCampaigns(req.auth!.acentaId)).find((c) => c.campaign.id === campaign.id)!), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseCampaignInput(req.body ?? {});
  const campaign = await campaignsService.updateCampaign(req.auth!.acentaId, req.params.id, input);
  if (!campaign) throw new AppError("Kampanya bulunamadı.", 404);
  sendSuccess(res, serializeCampaign((await campaignsService.listCampaigns(req.auth!.acentaId)).find((c) => c.campaign.id === campaign.id)!));
}

export async function setStatus(req: Request, res: Response): Promise<void> {
  const campaign = await campaignsService.setCampaignStatus(req.auth!.acentaId, req.params.id, String((req.body ?? {}).status));
  if (!campaign) throw new AppError("Kampanya bulunamadı.", 404);
  sendSuccess(res, serializeCampaign((await campaignsService.listCampaigns(req.auth!.acentaId)).find((c) => c.campaign.id === campaign.id)!));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const detail = await campaignsService.getCampaignDetail(req.auth!.acentaId, req.params.id);
  if (!detail) throw new AppError("Kampanya bulunamadı.", 404);

  const c = detail.campaign;
  sendSuccess(res, {
    id: c.id,
    name: c.name,
    description: c.description,
    shortPromoText: c.shortPromoText,
    bannerImageUrl: c.bannerImageUrl,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null,
    minimumAmount: c.minimumAmount !== null ? Number(c.minimumAmount) : null,
    startAt: c.startAt.toISOString(),
    endAt: c.endAt.toISOString(),
    usageLimit: c.usageLimit,
    perCustomerLimit: c.perCustomerLimit,
    appliesToAllTours: c.appliesToAllTours,
    requiresCode: c.requiresCode,
    showOnPublicSite: c.showOnPublicSite,
    showOnHomepageBanner: c.showOnHomepageBanner,
    showDiscountTagOnCards: c.showDiscountTagOnCards,
    priority: c.priority,
    terms: c.terms,
    status: c.status,
    effectiveStatus: detail.effectiveStatus,
    tourIds: detail.tourIds,
    tours: detail.tours,
    usageCount: detail.usageCount,
    codes: detail.codes.map((code) => ({
      id: code.id,
      code: code.code,
      isActive: code.isActive,
      startAt: code.startAt ? code.startAt.toISOString() : null,
      endAt: code.endAt ? code.endAt.toISOString() : null,
      usageLimit: code.usageLimit,
      perCustomerLimit: code.perCustomerLimit,
      createdAt: code.createdAt.toISOString(),
    })),
    usageHistory: detail.usageHistory.map((usage) => ({
      id: usage.id,
      bookingReference: usage.booking?.reference ?? null,
      bookingStatus: usage.booking?.status ?? null,
      amountBeforeDiscount: Number(usage.amountBeforeDiscount),
      discountAmount: Number(usage.discountAmount),
      amountAfterDiscount: Number(usage.amountAfterDiscount),
      status: usage.status,
      usedAt: usage.usedAt.toISOString(),
      reversedAt: usage.reversedAt ? usage.reversedAt.toISOString() : null,
    })),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  });
}

const VALID_PERIODS: ReportPeriod[] = ["today", "last7", "last30", "this_month", "last_month", "this_year", "custom"];

export async function performance(req: Request, res: Response): Promise<void> {
  const period = req.query.period;
  const resolvedPeriod: ReportPeriod = typeof period === "string" && VALID_PERIODS.includes(period as ReportPeriod) ? (period as ReportPeriod) : "this_year";
  const range = resolveReportRange(
    resolvedPeriod,
    typeof req.query.from === "string" ? req.query.from : undefined,
    typeof req.query.to === "string" ? req.query.to : undefined
  );

  const rows = await analyticsService.getCampaignPerformance(req.auth!.acentaId, range);
  const row = rows.find((r) => r.campaignId === req.params.id);
  if (!row) {
    // The campaign exists but had zero events/bookings in range — still a
    // valid, zeroed response, not a 404 (the campaign itself is checked
    // separately by getOne).
    sendSuccess(res, {
      campaignId: req.params.id,
      views: 0,
      clicks: 0,
      viewToClickRate: null,
      sessionsReachingTourView: 0,
      attributedBookings: 0,
      attributedSalesAmount: 0,
      discountCodeUsageCount: 0,
      totalDiscountGiven: 0,
    });
    return;
  }
  sendSuccess(res, row);
}

function parseCodeInput(body: Record<string, unknown>): campaignsService.DiscountCodeInput {
  return {
    code: String(body.code ?? ""),
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    startAt: parseOptionalDate(body.startAt),
    endAt: parseOptionalDate(body.endAt),
    usageLimit: parseOptionalInt(body.usageLimit),
    perCustomerLimit: parseOptionalInt(body.perCustomerLimit),
  };
}

function serializeCode(code: Awaited<ReturnType<typeof campaignsService.createDiscountCode>>) {
  if (!code) return null;
  return {
    id: code.id,
    campaignId: code.campaignId,
    code: code.code,
    isActive: code.isActive,
    startAt: code.startAt ? code.startAt.toISOString() : null,
    endAt: code.endAt ? code.endAt.toISOString() : null,
    usageLimit: code.usageLimit,
    perCustomerLimit: code.perCustomerLimit,
    createdAt: code.createdAt.toISOString(),
  };
}

export async function createCode(req: Request, res: Response): Promise<void> {
  const code = await campaignsService.createDiscountCode(req.auth!.acentaId, req.params.id, parseCodeInput(req.body ?? {}));
  if (!code) throw new AppError("Kampanya bulunamadı.", 404);
  sendSuccess(res, serializeCode(code), 201);
}

export async function updateCode(req: Request, res: Response): Promise<void> {
  const code = await campaignsService.updateDiscountCode(req.auth!.acentaId, req.params.codeId, parseCodeInput(req.body ?? {}));
  if (!code) throw new AppError("Kod bulunamadı.", 404);
  sendSuccess(res, serializeCode(code));
}

export async function toggleCode(req: Request, res: Response): Promise<void> {
  const code = await campaignsService.setDiscountCodeActive(req.auth!.acentaId, req.params.codeId, Boolean((req.body ?? {}).isActive));
  if (!code) throw new AppError("Kod bulunamadı.", 404);
  sendSuccess(res, serializeCode(code));
}
