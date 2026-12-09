import { Request, Response } from "express";
import * as reportsService from "../services/reports.service";
import type { CustomerPerformanceMetric, ReportPeriod, TourSort } from "../services/reports.service";
import * as analyticsService from "../services/analytics.service";
import { assertFeatureEnabled, getEffectiveLimits } from "../services/subscriptions.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { toCsv } from "../utils/csv";
import { formatDate } from "../utils/format-date";

const VALID_PERIODS: ReportPeriod[] = ["today", "last7", "last30", "this_month", "last_month", "this_year", "custom"];

function parsePeriod(req: Request): { period: ReportPeriod; from?: string; to?: string } {
  const period = req.query.period;
  if (typeof period !== "string" || !VALID_PERIODS.includes(period as ReportPeriod)) {
    throw new AppError("Geçerli bir dönem seçiniz.", 422);
  }
  return {
    period: period as ReportPeriod,
    from: typeof req.query.from === "string" ? req.query.from : undefined,
    to: typeof req.query.to === "string" ? req.query.to : undefined,
  };
}

function resolveRangeFromRequest(req: Request) {
  const { period, from, to } = parsePeriod(req);
  return reportsService.resolveReportRange(period, from, to);
}

export async function summary(req: Request, res: Response): Promise<void> {
  const range = resolveRangeFromRequest(req);
  const result = await reportsService.getSalesSummary(req.auth!.acentaId, range);
  sendSuccess(res, { range: { start: range.start.toISOString(), end: range.end.toISOString() }, ...result });
}

export async function funnel(req: Request, res: Response): Promise<void> {
  await assertFeatureEnabled(
    req.auth!.acentaId,
    "advancedReports",
    "Gelişmiş raporlar mevcut paketinizde yer almıyor. Dönüşüm, trafik kaynağı ve kampanya raporları için paketinizi yükseltin."
  );
  const range = resolveRangeFromRequest(req);
  const result = await analyticsService.getConversionFunnel(req.auth!.acentaId, range);
  sendSuccess(res, result);
}

export async function campaignPerformanceReport(req: Request, res: Response): Promise<void> {
  await assertFeatureEnabled(
    req.auth!.acentaId,
    "advancedReports",
    "Gelişmiş raporlar mevcut paketinizde yer almıyor. Dönüşüm, trafik kaynağı ve kampanya raporları için paketinizi yükseltin."
  );
  const range = resolveRangeFromRequest(req);
  const result = await analyticsService.getCampaignPerformance(req.auth!.acentaId, range);
  sendSuccess(res, result);
}

export async function tourConversion(req: Request, res: Response): Promise<void> {
  await assertFeatureEnabled(
    req.auth!.acentaId,
    "advancedReports",
    "Gelişmiş raporlar mevcut paketinizde yer almıyor. Dönüşüm, trafik kaynağı ve kampanya raporları için paketinizi yükseltin."
  );
  const range = resolveRangeFromRequest(req);
  const result = await analyticsService.getTourConversion(req.auth!.acentaId, range);
  sendSuccess(res, result);
}

export async function utmSources(req: Request, res: Response): Promise<void> {
  await assertFeatureEnabled(
    req.auth!.acentaId,
    "advancedReports",
    "Gelişmiş raporlar mevcut paketinizde yer almıyor. Dönüşüm, trafik kaynağı ve kampanya raporları için paketinizi yükseltin."
  );
  const range = resolveRangeFromRequest(req);
  const result = await analyticsService.getUtmSourceReport(req.auth!.acentaId, range);
  sendSuccess(res, result);
}

export async function timeseries(req: Request, res: Response): Promise<void> {
  const range = resolveRangeFromRequest(req);
  const [series, distribution] = await Promise.all([
    reportsService.getTimeSeries(req.auth!.acentaId, range),
    reportsService.getStatusDistribution(req.auth!.acentaId, range),
  ]);
  sendSuccess(res, { ...series, statusDistribution: distribution });
}

const TOUR_SORTS: TourSort[] = ["bookings", "sales", "passengers"];

export async function tours(req: Request, res: Response): Promise<void> {
  const range = resolveRangeFromRequest(req);
  const result = await reportsService.getTourPerformance(req.auth!.acentaId, range, {
    sort: TOUR_SORTS.includes(req.query.sort as TourSort) ? (req.query.sort as TourSort) : undefined,
    search: typeof req.query.search === "string" ? req.query.search : undefined,
    page: Number(req.query.page) || 1,
    pageSize: Number(req.query.pageSize) || 20,
  });
  sendSuccess(res, result);
}

const CUSTOMER_METRICS: CustomerPerformanceMetric[] = ["top_spenders", "most_bookings", "new", "repeat"];

export async function customers(req: Request, res: Response): Promise<void> {
  const range = resolveRangeFromRequest(req);
  const metric = CUSTOMER_METRICS.includes(req.query.metric as CustomerPerformanceMetric)
    ? (req.query.metric as CustomerPerformanceMetric)
    : "top_spenders";
  const result = await reportsService.getCustomerPerformance(req.auth!.acentaId, range, metric);
  sendSuccess(res, result);
}

export async function sources(req: Request, res: Response): Promise<void> {
  const range = resolveRangeFromRequest(req);
  const result = await reportsService.getSourceReport(req.auth!.acentaId, range);
  sendSuccess(res, result);
}

const SOURCE_LABELS: Record<string, string> = {
  dashboard: "Acente Paneli (Manuel)",
  public_website: "Acente Web Sitesi",
  unknown: "Bilinmiyor",
};

async function assertReportingEnabled(acentaId: string): Promise<void> {
  const { features } = await getEffectiveLimits(acentaId);
  if (features.reporting === false) {
    throw new AppError("Raporlama/dışa aktarma özelliği mevcut paketinizde yer almıyor.", 403);
  }
}

export async function exportCsv(req: Request, res: Response): Promise<void> {
  await assertReportingEnabled(req.auth!.acentaId);

  const type = req.query.type;
  const range = resolveRangeFromRequest(req);
  const acentaId = req.auth!.acentaId;

  let csv: string;
  let filenamePrefix: string;

  if (type === "tours") {
    const { items } = await reportsService.getTourPerformance(acentaId, range, {
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      page: 1,
      pageSize: 100,
    });
    csv = toCsv(
      ["Tur", "Rezervasyon", "Yolcu", "Satış Tutarı", "Para Birimi", "İptal", "Ort. Rezervasyon Tutarı", "Doluluk (%)"],
      items.map((row) => [
        row.tourName,
        row.bookingCount,
        row.passengerCount,
        row.salesAmount.toFixed(2),
        row.currency,
        row.cancelledCount,
        row.avgBookingValue.toFixed(2),
        row.occupancyRate === null ? "Hesaplanamıyor" : row.occupancyRate,
      ])
    );
    filenamePrefix = "tur-performansi";
  } else if (type === "customers") {
    const metric = CUSTOMER_METRICS.includes(req.query.metric as CustomerPerformanceMetric)
      ? (req.query.metric as CustomerPerformanceMetric)
      : "top_spenders";
    const rows = await reportsService.getCustomerPerformance(acentaId, range, metric);
    if (metric === "new") {
      csv = toCsv(
        ["Ad Soyad", "E-posta", "Kayıt Tarihi"],
        (rows as { firstName: string; lastName: string; email: string; createdAt: string }[]).map((r) => [
          `${r.firstName} ${r.lastName}`,
          r.email,
          formatDate(r.createdAt),
        ])
      );
    } else {
      csv = toCsv(
        ["Ad Soyad", "E-posta", "Rezervasyon Sayısı", "Dönem İçi Harcama"],
        (rows as { firstName: string; lastName: string; email: string; bookingCount: number; spentInRange: number }[]).map((r) => [
          `${r.firstName} ${r.lastName}`,
          r.email,
          r.bookingCount,
          r.spentInRange.toFixed(2),
        ])
      );
    }
    filenamePrefix = "musteri-performansi";
  } else if (type === "sources") {
    const rows = await reportsService.getSourceReport(acentaId, range);
    csv = toCsv(
      ["Kaynak", "Rezervasyon", "Yolcu", "Satış Tutarı"],
      rows.map((r) => [SOURCE_LABELS[r.source] ?? r.source, r.bookingCount, r.passengerCount, r.salesAmount.toFixed(2)])
    );
    filenamePrefix = "rezervasyon-kaynaklari";
  } else if (type === "sales") {
    const result = await reportsService.getSalesSummary(acentaId, range);
    csv = toCsv(
      ["Para Birimi", "Oluşturulan", "Onaylanan", "İptal", "Red", "Talep Edilen Tutar", "Gerçekleşen Satış", "Tahsil Edilen", "Ort. Rezervasyon Tutarı"],
      result.byCurrency.map((r) => [
        r.currency,
        r.createdCount,
        r.confirmedCount,
        r.cancelledCount,
        r.rejectedCount,
        r.totalRequestedAmount.toFixed(2),
        r.realizedSalesAmount.toFixed(2),
        r.collectedAmount.toFixed(2),
        r.avgBookingValue.toFixed(2),
      ])
    );
    filenamePrefix = "satis-ozeti";
  } else {
    throw new AppError("Geçerli bir rapor türü seçiniz.", 422);
  }

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filenamePrefix}-${Date.now()}.csv"`);
  // UTF-8 BOM so Excel on Windows renders Turkish characters correctly.
  res.send("﻿" + csv);
}
