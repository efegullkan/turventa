import { Op } from "sequelize";
import { Booking, Customer, Tour, TourDeparture } from "../models";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";
import { addDays, turkeyDateKey, turkeyEndOfDay, turkeyMonthKey, turkeyStartOfDay, turkeyStartOfMonth, turkeyStartOfYear } from "../utils/timezone";

export type ReportPeriod = "today" | "last7" | "last30" | "this_month" | "last_month" | "this_year" | "custom";

export interface ReportRange {
  start: Date;
  end: Date;
}

/**
 * All period presets resolve to Turkey-local day boundaries (utils/timezone),
 * not UTC ones — "bugün" means Turkey's today. Every report below filters
 * bookings by `createdAt` (when the reservation was made), consistently,
 * which is what "satış dönemi" means throughout this module.
 */
export function resolveReportRange(period: ReportPeriod, customFrom?: string, customTo?: string): ReportRange {
  const now = new Date();
  switch (period) {
    case "today":
      return { start: turkeyStartOfDay(now), end: turkeyEndOfDay(now) };
    case "last7":
      return { start: turkeyStartOfDay(addDays(now, -6)), end: turkeyEndOfDay(now) };
    case "last30":
      return { start: turkeyStartOfDay(addDays(now, -29)), end: turkeyEndOfDay(now) };
    case "this_month":
      return { start: turkeyStartOfMonth(now), end: turkeyEndOfDay(now) };
    case "last_month": {
      const firstOfThisMonth = turkeyStartOfMonth(now);
      const aMomentLastMonth = new Date(firstOfThisMonth.getTime() - 1);
      return { start: turkeyStartOfMonth(aMomentLastMonth), end: turkeyEndOfDay(aMomentLastMonth) };
    }
    case "this_year":
      return { start: turkeyStartOfYear(now), end: turkeyEndOfDay(now) };
    case "custom": {
      if (!customFrom || !customTo) {
        throw new AppError("Özel tarih aralığı için başlangıç ve bitiş tarihi gereklidir.", 422);
      }
      const start = turkeyStartOfDay(new Date(customFrom));
      const end = turkeyEndOfDay(new Date(customTo));
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        throw new AppError("Geçerli bir tarih aralığı giriniz.", 422);
      }
      if (start.getTime() > end.getTime()) {
        throw new AppError("Başlangıç tarihi bitiş tarihinden sonra olamaz.", 422);
      }
      return { start, end };
    }
    default:
      throw new AppError("Geçerli bir dönem seçiniz.", 422);
  }
}

const ACTIVE_STATUS_SQL = `status NOT IN ('cancelled','rejected')`;

interface SalesByCurrencyRow {
  currency: string;
  createdCount: string;
  confirmedCount: string;
  cancelledCount: string;
  rejectedCount: string;
  totalRequestedAmount: string | null;
  realizedSalesAmount: string | null;
  collectedAmount: string | null;
}

export interface SalesByCurrency {
  currency: string;
  createdCount: number;
  confirmedCount: number;
  cancelledCount: number;
  rejectedCount: number;
  totalRequestedAmount: number;
  realizedSalesAmount: number;
  collectedAmount: number;
  avgBookingValue: number;
}

export interface SalesSummary {
  byCurrency: SalesByCurrency[];
  totalPassengers: number;
  newCustomerCount: number;
  repeatCustomerCount: number;
  /** Plain-language explanation of what each figure represents — surfaced
   * in the UI so nobody mistakes "realizedSalesAmount" for an actual
   * payment-collection figure (that's `collectedAmount`, a separate, real,
   * manually-tracked ledger this app already has — see BookingPayment). */
  definitions: {
    totalRequestedAmount: string;
    realizedSalesAmount: string;
    collectedAmount: string;
    avgBookingValue: string;
    totalPassengers: string;
    repeatCustomerCount: string;
  };
}

const DEFINITIONS: SalesSummary["definitions"] = {
  totalRequestedAmount: "Dönem içinde oluşturulan tüm rezervasyonların toplam tutarı (iptal/red dahil).",
  realizedSalesAmount: "İptal veya red edilmemiş rezervasyonların toplam tutarı. Bu bir tahsilat tutarı değildir.",
  collectedAmount: "Rezervasyonlara karşılık acentenin elle kaydettiği gerçek tahsilat tutarı (Tahsilat/İade kayıtlarından).",
  avgBookingValue: "Gerçekleşen satış tutarının, dönemde oluşturulan rezervasyon sayısına bölünmesiyle hesaplanır.",
  totalPassengers: "İptal veya red edilmemiş rezervasyonlardaki toplam yolcu (yetişkin + çocuk) sayısı.",
  repeatCustomerCount: "Bu dönemde rezervasyon yapan ve tüm zamanlarda en az 2 geçerli (iptal/red olmayan) rezervasyonu bulunan tekil müşteri sayısı.",
};

export async function getSalesSummary(acentaId: string, range: ReportRange): Promise<SalesSummary> {
  const byCurrencyRows = (await Booking.findAll({
    attributes: [
      "currency",
      [sequelize.fn("COUNT", sequelize.col("id")), "createdCount"],
      [sequelize.literal(`COUNT(CASE WHEN status IN ('confirmed','completed') THEN 1 END)`), "confirmedCount"],
      [sequelize.literal(`COUNT(CASE WHEN status = 'cancelled' THEN 1 END)`), "cancelledCount"],
      [sequelize.literal(`COUNT(CASE WHEN status = 'rejected' THEN 1 END)`), "rejectedCount"],
      [sequelize.fn("SUM", sequelize.col("total_price")), "totalRequestedAmount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN total_price ELSE 0 END)`), "realizedSalesAmount"],
      [sequelize.fn("SUM", sequelize.col("collected_amount")), "collectedAmount"],
    ],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["currency"],
    raw: true,
  })) as unknown as SalesByCurrencyRow[];

  const byCurrency: SalesByCurrency[] = byCurrencyRows.map((row) => {
    const createdCount = Number(row.createdCount);
    const realizedSalesAmount = Number(row.realizedSalesAmount ?? 0);
    return {
      currency: row.currency,
      createdCount,
      confirmedCount: Number(row.confirmedCount),
      cancelledCount: Number(row.cancelledCount),
      rejectedCount: Number(row.rejectedCount),
      totalRequestedAmount: Number(row.totalRequestedAmount ?? 0),
      realizedSalesAmount,
      collectedAmount: Number(row.collectedAmount ?? 0),
      avgBookingValue: createdCount > 0 ? realizedSalesAmount / createdCount : 0,
    };
  });

  const [passengerRow] = (await Booking.findAll({
    attributes: [[sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN participant_count ELSE 0 END)`), "totalPassengers"]],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    raw: true,
  })) as unknown as { totalPassengers: string | null }[];

  const newCustomerCount = await Customer.count({
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
  });

  const inRangeCustomerIds = (await Booking.findAll({
    attributes: [[sequelize.fn("DISTINCT", sequelize.col("customer_id")), "customerId"]],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    raw: true,
  })) as unknown as { customerId: string }[];

  let repeatCustomerCount = 0;
  if (inRangeCustomerIds.length > 0) {
    const lifetimeRows = (await Booking.findAll({
      attributes: [
        "customerId",
        [sequelize.literal(`COUNT(CASE WHEN ${ACTIVE_STATUS_SQL} THEN 1 END)`), "activeCount"],
      ],
      where: { acentaId, customerId: inRangeCustomerIds.map((r) => r.customerId) },
      group: ["customerId"],
      raw: true,
    })) as unknown as { customerId: string; activeCount: string }[];
    repeatCustomerCount = lifetimeRows.filter((r) => Number(r.activeCount) >= 2).length;
  }

  return {
    byCurrency,
    totalPassengers: Number(passengerRow?.totalPassengers ?? 0),
    newCustomerCount,
    repeatCustomerCount,
    definitions: DEFINITIONS,
  };
}

export type ReportGranularity = "day" | "month";

export function resolveGranularity(range: ReportRange): ReportGranularity {
  const days = (range.end.getTime() - range.start.getTime()) / (24 * 60 * 60 * 1000);
  return days <= 62 ? "day" : "month";
}

export interface TimeSeriesPoint {
  bucket: string;
  bookingCount: number;
  salesAmount: number;
  passengerCount: number;
}

export interface TimeSeries {
  granularity: ReportGranularity;
  currency: string;
  points: TimeSeriesPoint[];
}

/** Picks the currency with the most bookings in range (defaulting to TRY
 * when there are none) so the chart represents one consistent unit instead
 * of silently summing mismatched currencies together. */
async function resolveDominantCurrency(acentaId: string, range: ReportRange): Promise<string> {
  const [row] = (await Booking.findAll({
    attributes: ["currency", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["currency"],
    order: [[sequelize.literal("count"), "DESC"]],
    raw: true,
  })) as unknown as { currency: string; count: string }[];
  return row?.currency ?? "TRY";
}

export async function getTimeSeries(acentaId: string, range: ReportRange): Promise<TimeSeries> {
  const granularity = resolveGranularity(range);
  const currency = await resolveDominantCurrency(acentaId, range);

  const truncUnit = granularity === "day" ? "day" : "month";
  const format = granularity === "day" ? "YYYY-MM-DD" : "YYYY-MM";

  const rows = (await sequelize.query(
    `SELECT
       to_char(date_trunc(:truncUnit, created_at AT TIME ZONE 'Europe/Istanbul'), :format) AS bucket,
       COUNT(*) AS "bookingCount",
       SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN total_price ELSE 0 END) AS "salesAmount",
       SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN participant_count ELSE 0 END) AS "passengerCount"
     FROM bookings
     WHERE acenta_id = :acentaId AND currency = :currency AND created_at BETWEEN :start AND :end
     GROUP BY bucket
     ORDER BY bucket`,
    {
      replacements: { truncUnit, format, acentaId, currency, start: range.start, end: range.end },
      type: "SELECT",
    }
  )) as unknown as { bucket: string; bookingCount: string; salesAmount: string | null; passengerCount: string | null }[];

  const byBucket = new Map(rows.map((r) => [r.bucket, r]));

  const keys: string[] = [];
  if (granularity === "day") {
    for (let cursor = range.start; cursor.getTime() <= range.end.getTime(); cursor = addDays(cursor, 1)) {
      keys.push(turkeyDateKey(cursor));
    }
  } else {
    let cursor = turkeyStartOfMonth(range.start);
    while (cursor.getTime() <= range.end.getTime()) {
      keys.push(turkeyMonthKey(cursor));
      cursor = turkeyStartOfMonth(addDays(cursor, 32));
    }
  }

  const points: TimeSeriesPoint[] = keys.map((key) => {
    const row = byBucket.get(key);
    return {
      bucket: key,
      bookingCount: row ? Number(row.bookingCount) : 0,
      salesAmount: row ? Number(row.salesAmount ?? 0) : 0,
      passengerCount: row ? Number(row.passengerCount ?? 0) : 0,
    };
  });

  return { granularity, currency, points };
}

export interface StatusDistribution {
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  rejected: number;
}

export async function getStatusDistribution(acentaId: string, range: ReportRange): Promise<StatusDistribution> {
  const rows = (await Booking.findAll({
    attributes: ["status", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["status"],
    raw: true,
  })) as unknown as { status: string; count: string }[];

  const result: StatusDistribution = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, rejected: 0 };
  for (const row of rows) {
    if (row.status in result) result[row.status as keyof StatusDistribution] = Number(row.count);
  }
  return result;
}

export interface TourPerformanceRow {
  tourId: string;
  tourName: string;
  currency: string;
  bookingCount: number;
  passengerCount: number;
  salesAmount: number;
  cancelledCount: number;
  avgBookingValue: number;
  /** null = "Hesaplanamıyor" — no non-cancelled departure with capacity to
   * measure against, rather than a misleading 0%. */
  occupancyRate: number | null;
}

export type TourSort = "bookings" | "sales" | "passengers";

export interface TourPerformanceFilters {
  sort?: TourSort;
  search?: string;
  page: number;
  pageSize: number;
}

const MAX_PAGE_SIZE = 100;

/**
 * Occupancy is lifetime, not period-bound: it reflects every non-cancelled
 * departure this tour has ever had (past or future), because kontenjan
 * utilization is a capacity-planning metric independent of when a booking
 * happened to be made. A cancelled departure contributes neither its
 * capacity nor its bookings to the ratio. A tour with no non-cancelled
 * departures (or zero total capacity) reports occupancyRate: null.
 */
export async function getTourPerformance(
  acentaId: string,
  range: ReportRange,
  filters: TourPerformanceFilters
): Promise<{ items: TourPerformanceRow[]; total: number }> {
  const tourWhere: Record<string | symbol, unknown> = { acentaId };
  if (filters.search?.trim()) {
    tourWhere.name = { [Op.iLike]: `%${filters.search.trim()}%` };
  }
  const tours = await Tour.findAll({ where: tourWhere, order: [["name", "ASC"]] });
  if (tours.length === 0) return { items: [], total: 0 };

  const tourIds = tours.map((t) => t.id);

  const bookingRows = (await Booking.findAll({
    attributes: [
      "tourId",
      [sequelize.fn("COUNT", sequelize.col("id")), "bookingCount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN participant_count ELSE 0 END)`), "passengerCount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN total_price ELSE 0 END)`), "salesAmount"],
      [sequelize.literal(`COUNT(CASE WHEN status = 'cancelled' THEN 1 END)`), "cancelledCount"],
    ],
    where: { acentaId, tourId: tourIds, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["tourId"],
    raw: true,
  })) as unknown as {
    tourId: string;
    bookingCount: string;
    passengerCount: string | null;
    salesAmount: string | null;
    cancelledCount: string;
  }[];
  const bookingByTour = new Map(bookingRows.map((r) => [r.tourId, r]));

  const nonCancelledDepartures = (await TourDeparture.findAll({
    attributes: ["id", "tourId", "capacity"],
    where: { tourId: tourIds, status: { [Op.ne]: "cancelled" } },
    raw: true,
  })) as unknown as { id: string; tourId: string; capacity: number }[];

  const capacityByTour = new Map<string, number>();
  const departureIdsByTour = new Map<string, string[]>();
  for (const d of nonCancelledDepartures) {
    capacityByTour.set(d.tourId, (capacityByTour.get(d.tourId) ?? 0) + Number(d.capacity));
    departureIdsByTour.set(d.tourId, [...(departureIdsByTour.get(d.tourId) ?? []), d.id]);
  }

  const allDepartureIds = nonCancelledDepartures.map((d) => d.id);
  const bookedByDeparture = new Map<string, number>();
  if (allDepartureIds.length > 0) {
    const bookedRows = (await Booking.findAll({
      attributes: ["departureId", [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN participant_count ELSE 0 END)`), "bookedSum"]],
      where: { departureId: allDepartureIds },
      group: ["departureId"],
      raw: true,
    })) as unknown as { departureId: string; bookedSum: string | null }[];
    for (const row of bookedRows) {
      bookedByDeparture.set(row.departureId, Number(row.bookedSum ?? 0));
    }
  }

  const items: TourPerformanceRow[] = tours.map((tour) => {
    const stats = bookingByTour.get(tour.id);
    const bookingCount = stats ? Number(stats.bookingCount) : 0;
    const salesAmount = stats ? Number(stats.salesAmount ?? 0) : 0;

    const capacity = capacityByTour.get(tour.id) ?? 0;
    const departureIds = departureIdsByTour.get(tour.id) ?? [];
    const booked = departureIds.reduce((sum, id) => sum + (bookedByDeparture.get(id) ?? 0), 0);

    return {
      tourId: tour.id,
      tourName: tour.name,
      currency: tour.currency,
      bookingCount,
      passengerCount: stats ? Number(stats.passengerCount ?? 0) : 0,
      salesAmount,
      cancelledCount: stats ? Number(stats.cancelledCount) : 0,
      avgBookingValue: bookingCount > 0 ? salesAmount / bookingCount : 0,
      occupancyRate: capacity > 0 ? Math.round((booked / capacity) * 1000) / 10 : null,
    };
  });

  const sortKey = filters.sort === "sales" ? "salesAmount" : filters.sort === "passengers" ? "passengerCount" : "bookingCount";
  items.sort((a, b) => b[sortKey] - a[sortKey]);

  const total = items.length;
  const safePage = Math.max(1, Math.floor(filters.page) || 1);
  const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(filters.pageSize) || 20));
  const paged = items.slice((safePage - 1) * safePageSize, (safePage - 1) * safePageSize + safePageSize);

  return { items: paged, total };
}

export type CustomerPerformanceMetric = "top_spenders" | "most_bookings" | "new" | "repeat";

export interface CustomerPerformanceRow {
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  bookingCount: number;
  spentInRange: number;
}

const CUSTOMER_PERFORMANCE_LIMIT = 20;

export async function getCustomerPerformance(
  acentaId: string,
  range: ReportRange,
  metric: CustomerPerformanceMetric
): Promise<CustomerPerformanceRow[] | { id: string; firstName: string; lastName: string; email: string; createdAt: string }[]> {
  if (metric === "new") {
    const customers = await Customer.findAll({
      where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
      order: [["createdAt", "DESC"]],
      limit: CUSTOMER_PERFORMANCE_LIMIT,
    });
    return customers.map((c) => ({
      id: c.id,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      createdAt: c.createdAt.toISOString(),
    }));
  }

  const rangeRows = (await Booking.findAll({
    attributes: [
      "customerId",
      [sequelize.fn("COUNT", sequelize.col("id")), "bookingCount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN total_price ELSE 0 END)`), "spentInRange"],
    ],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["customerId"],
    raw: true,
  })) as unknown as { customerId: string; bookingCount: string; spentInRange: string | null }[];

  let eligibleIds = rangeRows.map((r) => r.customerId);

  if (metric === "repeat" && eligibleIds.length > 0) {
    const lifetimeRows = (await Booking.findAll({
      attributes: ["customerId", [sequelize.literal(`COUNT(CASE WHEN ${ACTIVE_STATUS_SQL} THEN 1 END)`), "activeCount"]],
      where: { acentaId, customerId: eligibleIds },
      group: ["customerId"],
      raw: true,
    })) as unknown as { customerId: string; activeCount: string }[];
    const repeatIds = new Set(lifetimeRows.filter((r) => Number(r.activeCount) >= 2).map((r) => r.customerId));
    eligibleIds = eligibleIds.filter((id) => repeatIds.has(id));
  }

  if (eligibleIds.length === 0) return [];

  const customers = await Customer.findAll({ where: { id: eligibleIds, acentaId } });
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const statsMap = new Map(rangeRows.map((r) => [r.customerId, r]));

  const rows: CustomerPerformanceRow[] = eligibleIds
    .map((id) => {
      const customer = customerMap.get(id);
      const stats = statsMap.get(id);
      if (!customer || !stats) return null;
      return {
        customerId: id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        bookingCount: Number(stats.bookingCount),
        spentInRange: Number(stats.spentInRange ?? 0),
      };
    })
    .filter((r): r is CustomerPerformanceRow => r !== null);

  rows.sort((a, b) => (metric === "most_bookings" ? b.bookingCount - a.bookingCount : b.spentInRange - a.spentInRange));

  return rows.slice(0, CUSTOMER_PERFORMANCE_LIMIT);
}

export interface SourceReportRow {
  source: string;
  bookingCount: number;
  passengerCount: number;
  salesAmount: number;
}

export async function getSourceReport(acentaId: string, range: ReportRange): Promise<SourceReportRow[]> {
  const rows = (await Booking.findAll({
    attributes: [
      "source",
      [sequelize.fn("COUNT", sequelize.col("id")), "bookingCount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN participant_count ELSE 0 END)`), "passengerCount"],
      [sequelize.literal(`SUM(CASE WHEN ${ACTIVE_STATUS_SQL} THEN total_price ELSE 0 END)`), "salesAmount"],
    ],
    where: { acentaId, createdAt: { [Op.between]: [range.start, range.end] } },
    group: ["source"],
    raw: true,
  })) as unknown as { source: string | null; bookingCount: string; passengerCount: string | null; salesAmount: string | null }[];

  return rows.map((row) => ({
    source: row.source ?? "unknown",
    bookingCount: Number(row.bookingCount),
    passengerCount: Number(row.passengerCount ?? 0),
    salesAmount: Number(row.salesAmount ?? 0),
  }));
}
