import { Op, UniqueConstraintError } from "sequelize";
import { AnalyticsEvent, Booking, Campaign, DiscountUsage, Tour } from "../models";
import type { AnalyticsEventType } from "../models/analytics-event.model";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";
import type { ReportRange } from "./reports.service";

/** booking_success is deliberately excluded — it is only ever written
 * server-side, from inside bookings.service.ts after a booking genuinely
 * commits, never accepted from a client request. See recordBookingSuccess. */
export const ALLOWED_CLIENT_EVENT_TYPES: AnalyticsEventType[] = [
  "page_view",
  "tour_view",
  "campaign_view",
  "campaign_click",
  "booking_form_start",
  "discount_code_applied",
  "booking_submit",
];

const MAX_LEN = { path: 500, utm: 100, sessionId: 100, eventId: 60 };

function truncate(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export interface ClientEventInput {
  type: unknown;
  sessionId: unknown;
  path?: unknown;
  tourId?: unknown;
  campaignId?: unknown;
  discountCodeId?: unknown;
  utmSource?: unknown;
  utmMedium?: unknown;
  utmCampaign?: unknown;
  eventId?: unknown;
}

/**
 * Public ingestion entry point — allowlists event types (never an arbitrary
 * string), strips anything not in the known-safe field set, and treats a
 * repeated eventId as a no-op success rather than a duplicate row (the
 * unique index on (acenta_id, event_id) is what actually enforces this; a
 * UniqueConstraintError here just means "already recorded, nothing to do").
 */
export async function recordClientEvent(acentaId: string, input: ClientEventInput): Promise<void> {
  if (typeof input.type !== "string" || !ALLOWED_CLIENT_EVENT_TYPES.includes(input.type as AnalyticsEventType)) {
    throw new AppError("Geçersiz olay türü.", 422);
  }
  const sessionId = truncate(input.sessionId, MAX_LEN.sessionId);
  if (!sessionId) {
    throw new AppError("Geçersiz oturum kimliği.", 422);
  }

  try {
    await AnalyticsEvent.create({
      acentaId,
      type: input.type as AnalyticsEventType,
      sessionId,
      path: truncate(input.path, MAX_LEN.path),
      tourId: typeof input.tourId === "string" ? input.tourId : null,
      campaignId: typeof input.campaignId === "string" ? input.campaignId : null,
      discountCodeId: typeof input.discountCodeId === "string" ? input.discountCodeId : null,
      utmSource: truncate(input.utmSource, MAX_LEN.utm),
      utmMedium: truncate(input.utmMedium, MAX_LEN.utm),
      utmCampaign: truncate(input.utmCampaign, MAX_LEN.utm),
      eventId: truncate(input.eventId, MAX_LEN.eventId),
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) return;
    throw err;
  }
}

interface BookingSuccessInput {
  acentaId: string;
  sessionId: string | null;
  tourId: string;
  campaignId: string | null;
  discountCodeId: string | null;
  bookingId: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
}

/** The only writer of 'booking_success' events — called from
 * bookings.service.ts after a booking transaction has actually committed.
 * Best-effort: a failure here must never surface as a booking failure. The
 * eventId is deterministic (one per booking), so a retry can never double-count. */
export async function recordBookingSuccess(input: BookingSuccessInput): Promise<void> {
  if (!input.sessionId) return;
  try {
    await AnalyticsEvent.create({
      acentaId: input.acentaId,
      type: "booking_success",
      sessionId: input.sessionId,
      tourId: input.tourId,
      campaignId: input.campaignId,
      discountCodeId: input.discountCodeId,
      bookingId: input.bookingId,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      eventId: `booking_success:${input.bookingId}`,
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) return;
    // Analytics delivery is not part of the booking's contract.
  }
}

/** Resolves the UTM values to snapshot onto a new booking: the earliest
 * event in this session that actually carried UTM data (normally the first
 * page_view of the visit). Missing or unknown source never blocks booking
 * creation — it's reported as "Doğrudan / Bilinmiyor". */
export async function resolveSessionUtm(
  acentaId: string,
  sessionId: string | null
): Promise<{ utmSource: string | null; utmMedium: string | null; utmCampaign: string | null }> {
  if (!sessionId) return { utmSource: null, utmMedium: null, utmCampaign: null };
  const event = await AnalyticsEvent.findOne({
    where: { acentaId, sessionId, utmSource: { [Op.not]: null } },
    order: [["createdAt", "ASC"]],
  });
  if (!event) return { utmSource: null, utmMedium: null, utmCampaign: null };
  return { utmSource: event.utmSource, utmMedium: event.utmMedium, utmCampaign: event.utmCampaign };
}

const FUNNEL_STAGES: { type: AnalyticsEventType; label: string }[] = [
  { type: "page_view", label: "Site Ziyaretleri" },
  { type: "tour_view", label: "Tur Detay Görüntülemeleri" },
  { type: "booking_form_start", label: "Rezervasyon Formuna Başlayanlar" },
  { type: "booking_submit", label: "Rezervasyon Gönderimini Başlatanlar" },
  { type: "booking_success", label: "Başarıyla Oluşturulan Rezervasyonlar" },
];

export interface FunnelStage {
  type: AnalyticsEventType;
  label: string;
  eventCount: number;
  sessionCount: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

/**
 * Counts both raw events and DISTINCT sessions per stage — a session can
 * view the same tour five times, that's one session, not five "conversions"
 * worth of signal, so the conversion ratios below are always computed on
 * session counts, never event counts.
 *
 * Window: the selected report period, full stop. A session counts as having
 * reached a stage if that stage's event occurred anywhere inside the
 * period — no additional same-day or rolling-session-timeout requirement,
 * which is deliberately documented rather than assumed (see windowDescription).
 */
export async function getConversionFunnel(
  acentaId: string,
  range: ReportRange
): Promise<{ stages: FunnelStage[]; windowDescription: string }> {
  const rows = (await AnalyticsEvent.findAll({
    attributes: [
      "type",
      [sequelize.fn("COUNT", sequelize.col("id")), "eventCount"],
      [sequelize.fn("COUNT", sequelize.fn("DISTINCT", sequelize.col("session_id"))), "sessionCount"],
    ],
    where: {
      acentaId,
      type: FUNNEL_STAGES.map((s) => s.type),
      createdAt: { [Op.between]: [range.start, range.end] },
    },
    group: ["type"],
    raw: true,
  })) as unknown as { type: AnalyticsEventType; eventCount: string; sessionCount: string }[];

  const byType = new Map(rows.map((r) => [r.type, { eventCount: Number(r.eventCount), sessionCount: Number(r.sessionCount) }]));

  let previousSessionCount: number | null = null;
  const stages: FunnelStage[] = FUNNEL_STAGES.map((stage) => {
    const data = byType.get(stage.type) ?? { eventCount: 0, sessionCount: 0 };
    let conversionFromPrevious: number | null = null;
    let dropOffFromPrevious: number | null = null;
    if (previousSessionCount !== null) {
      conversionFromPrevious = previousSessionCount > 0 ? Math.round((data.sessionCount / previousSessionCount) * 1000) / 10 : null;
      dropOffFromPrevious = conversionFromPrevious !== null ? Math.round((100 - conversionFromPrevious) * 10) / 10 : null;
    }
    previousSessionCount = data.sessionCount;
    return { type: stage.type, label: stage.label, eventCount: data.eventCount, sessionCount: data.sessionCount, conversionFromPrevious, dropOffFromPrevious };
  });

  return {
    stages,
    windowDescription:
      "Dönüşüm penceresi: seçilen rapor dönemi. Bir oturumun bir aşamaya ulaşmış sayılması için o aşamanın olayının seçilen tarih aralığında en az bir kez gerçekleşmesi yeterlidir; aşamalar arasında ayrıca bir zaman sınırı uygulanmaz.",
  };
}

export interface CampaignPerformanceRow {
  campaignId: string;
  campaignName: string;
  views: number;
  clicks: number;
  viewToClickRate: number | null;
  /** Sessions that viewed/clicked this campaign AND later (same period) had
   * a tour_view — a correlation, not proof of causation. Labeled as such in
   * the UI, never "caused by this campaign". */
  sessionsReachingTourView: number;
  /** Hard fact: bookings whose campaignId is this campaign — i.e. the
   * discount was genuinely applied, not merely "the campaign was seen". */
  attributedBookings: number;
  attributedSalesAmount: number;
  discountCodeUsageCount: number;
  totalDiscountGiven: number;
}

export async function getCampaignPerformance(acentaId: string, range: ReportRange): Promise<CampaignPerformanceRow[]> {
  const campaigns = await Campaign.findAll({ where: { acentaId } });
  if (campaigns.length === 0) return [];
  const campaignIds = campaigns.map((c) => c.id);

  const viewClickRows = (await AnalyticsEvent.findAll({
    attributes: ["campaignId", "type", "sessionId"],
    where: { acentaId, campaignId: campaignIds, type: ["campaign_view", "campaign_click"], createdAt: { [Op.between]: [range.start, range.end] } },
    raw: true,
  })) as unknown as { campaignId: string; type: string; sessionId: string }[];

  const viewsByCampaign = new Map<string, number>();
  const clicksByCampaign = new Map<string, number>();
  const sessionsByCampaign = new Map<string, Set<string>>();
  const allInvolvedSessions = new Set<string>();
  for (const row of viewClickRows) {
    if (row.type === "campaign_view") viewsByCampaign.set(row.campaignId, (viewsByCampaign.get(row.campaignId) ?? 0) + 1);
    if (row.type === "campaign_click") clicksByCampaign.set(row.campaignId, (clicksByCampaign.get(row.campaignId) ?? 0) + 1);
    const set = sessionsByCampaign.get(row.campaignId) ?? new Set<string>();
    set.add(row.sessionId);
    sessionsByCampaign.set(row.campaignId, set);
    allInvolvedSessions.add(row.sessionId);
  }

  const tourViewSessions = allInvolvedSessions.size
    ? new Set(
        (
          (await AnalyticsEvent.findAll({
            attributes: ["sessionId"],
            where: { acentaId, type: "tour_view", sessionId: Array.from(allInvolvedSessions), createdAt: { [Op.between]: [range.start, range.end] } },
            raw: true,
          })) as unknown as { sessionId: string }[]
        ).map((r) => r.sessionId)
      )
    : new Set<string>();

  const bookingRows = (await Booking.findAll({
    attributes: ["campaignId", [sequelize.fn("COUNT", sequelize.col("id")), "count"], [sequelize.literal(`SUM(CASE WHEN status NOT IN ('cancelled','rejected') THEN total_price ELSE 0 END)`), "sales"]],
    where: { acentaId, campaignId: campaignIds, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["campaignId"],
    raw: true,
  })) as unknown as { campaignId: string; count: string; sales: string | null }[];
  const bookingByCampaign = new Map(bookingRows.map((r) => [r.campaignId, r]));

  const usageRows = (await DiscountUsage.findAll({
    attributes: [
      "campaignId",
      [sequelize.literal(`COUNT(CASE WHEN discount_code_id IS NOT NULL THEN 1 END)`), "codeUsageCount"],
      [sequelize.fn("SUM", sequelize.col("discount_amount")), "totalDiscount"],
    ],
    where: { acentaId, campaignId: campaignIds, status: "applied", usedAt: { [Op.between]: [range.start, range.end] } },
    group: ["campaignId"],
    raw: true,
  })) as unknown as { campaignId: string; codeUsageCount: string; totalDiscount: string | null }[];
  const usageByCampaign = new Map(usageRows.map((r) => [r.campaignId, r]));

  return campaigns.map((campaign) => {
    const views = viewsByCampaign.get(campaign.id) ?? 0;
    const clicks = clicksByCampaign.get(campaign.id) ?? 0;
    const sessions = sessionsByCampaign.get(campaign.id) ?? new Set<string>();
    let sessionsReachingTourView = 0;
    for (const sessionId of sessions) {
      if (tourViewSessions.has(sessionId)) sessionsReachingTourView += 1;
    }
    const bookingRow = bookingByCampaign.get(campaign.id);
    const usageRow = usageByCampaign.get(campaign.id);

    return {
      campaignId: campaign.id,
      campaignName: campaign.name,
      views,
      clicks,
      viewToClickRate: views > 0 ? Math.round((clicks / views) * 1000) / 10 : null,
      sessionsReachingTourView,
      attributedBookings: bookingRow ? Number(bookingRow.count) : 0,
      attributedSalesAmount: bookingRow ? Number(bookingRow.sales ?? 0) : 0,
      discountCodeUsageCount: usageRow ? Number(usageRow.codeUsageCount) : 0,
      totalDiscountGiven: usageRow ? Number(usageRow.totalDiscount ?? 0) : 0,
    };
  });
}

export interface TourConversionRow {
  tourId: string;
  tourName: string;
  views: number;
  formStarts: number;
  submits: number;
  successes: number;
  /** null when there are no views to divide by — never a fabricated 0%. */
  conversionRate: number | null;
}

export async function getTourConversion(acentaId: string, range: ReportRange): Promise<TourConversionRow[]> {
  const tours = await Tour.findAll({ where: { acentaId } });
  if (tours.length === 0) return [];
  const tourIds = tours.map((t) => t.id);

  const rows = (await AnalyticsEvent.findAll({
    attributes: [
      "tourId",
      "type",
      [sequelize.fn("COUNT", sequelize.fn("DISTINCT", sequelize.col("session_id"))), "sessionCount"],
    ],
    where: {
      acentaId,
      tourId: tourIds,
      type: ["tour_view", "booking_form_start", "booking_submit", "booking_success"],
      createdAt: { [Op.between]: [range.start, range.end] },
    },
    group: ["tourId", "type"],
    raw: true,
  })) as unknown as { tourId: string; type: string; sessionCount: string }[];

  const byTour = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const entry = byTour.get(row.tourId) ?? {};
    entry[row.type] = Number(row.sessionCount);
    byTour.set(row.tourId, entry);
  }

  return tours
    .map((tour) => {
      const entry = byTour.get(tour.id) ?? {};
      const views = entry.tour_view ?? 0;
      const successes = entry.booking_success ?? 0;
      return {
        tourId: tour.id,
        tourName: tour.name,
        views,
        formStarts: entry.booking_form_start ?? 0,
        submits: entry.booking_submit ?? 0,
        successes,
        conversionRate: views > 0 ? Math.round((successes / views) * 1000) / 10 : null,
      };
    })
    .sort((a, b) => b.views - a.views);
}

export interface UtmSourceRow {
  source: string;
  visits: number;
  tourViews: number;
  bookingStarts: number;
  successfulBookings: number;
  conversionRate: number | null;
}

const DIRECT_LABEL = "Doğrudan / Bilinmiyor";

export async function getUtmSourceReport(acentaId: string, range: ReportRange): Promise<UtmSourceRow[]> {
  const rows = (await AnalyticsEvent.findAll({
    attributes: [
      [sequelize.fn("COALESCE", sequelize.col("utm_source"), sequelize.literal("'__direct__'")), "source"],
      "type",
      [sequelize.fn("COUNT", sequelize.fn("DISTINCT", sequelize.col("session_id"))), "sessionCount"],
    ],
    where: {
      acentaId,
      type: ["page_view", "tour_view", "booking_form_start", "booking_success"],
      createdAt: { [Op.between]: [range.start, range.end] },
    },
    group: ["source", "type"],
    raw: true,
  })) as unknown as { source: string; type: string; sessionCount: string }[];

  const bya = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const entry = bya.get(row.source) ?? {};
    entry[row.type] = Number(row.sessionCount);
    bya.set(row.source, entry);
  }

  return Array.from(bya.entries())
    .map(([source, entry]) => {
      const visits = entry.page_view ?? 0;
      const successfulBookings = entry.booking_success ?? 0;
      return {
        source: source === "__direct__" ? DIRECT_LABEL : source,
        visits,
        tourViews: entry.tour_view ?? 0,
        bookingStarts: entry.booking_form_start ?? 0,
        successfulBookings,
        conversionRate: visits > 0 ? Math.round((successfulBookings / visits) * 1000) / 10 : null,
      };
    })
    .sort((a, b) => b.visits - a.visits);
}
