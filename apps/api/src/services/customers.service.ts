import { Op, UniqueConstraintError, WhereOptions } from "sequelize";
import { Booking, Customer, CustomerTask, Tour, TourDeparture } from "../models";
import type { CustomerSource } from "../models/customer.model";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";

// Segment thresholds — coded and documented here rather than scattered, so
// "recent" / "dormant" mean one consistent thing everywhere they're used
// (customer list filter, segment counts, reports).
const RECENT_BOOKING_DAYS = 90;
const DORMANT_BOOKING_DAYS = 180;

export type CustomerSegment = "all" | "never_booked" | "has_booked" | "repeat" | "recent" | "dormant";

interface BookingStatsRow {
  customerId: string;
  totalCount: string;
  activeCount: string;
  lastBookingAt: string | Date | null;
  totalSpent: string | null;
}

export interface CustomerBookingStats {
  /** Every booking ever made by this customer, any status — "they tried N times". */
  bookingCount: number;
  /** Bookings that aren't cancelled/rejected — the basis for "repeat customer" and spend. */
  activeBookingCount: number;
  lastBookingAt: string | null;
  /** Sum of totalPrice for non-cancelled/rejected bookings only. */
  totalSpent: number;
}

/** One grouped query for however many customer ids are requested (or every
 * customer in the agency when `customerIds` is omitted) — never N+1. */
async function computeBookingStats(
  acentaId: string,
  customerIds?: string[]
): Promise<Map<string, CustomerBookingStats>> {
  const where: WhereOptions = { acentaId, ...(customerIds ? { customerId: customerIds } : {}) };

  const rows = (await Booking.findAll({
    attributes: [
      "customerId",
      [sequelize.fn("COUNT", sequelize.col("id")), "totalCount"],
      [
        sequelize.literal(`COUNT(CASE WHEN status NOT IN ('cancelled','rejected') THEN 1 END)`),
        "activeCount",
      ],
      [sequelize.fn("MAX", sequelize.col("created_at")), "lastBookingAt"],
      [
        sequelize.literal(`SUM(CASE WHEN status NOT IN ('cancelled','rejected') THEN total_price ELSE 0 END)`),
        "totalSpent",
      ],
    ],
    where,
    group: ["customerId"],
    raw: true,
  })) as unknown as BookingStatsRow[];

  const map = new Map<string, CustomerBookingStats>();
  for (const row of rows) {
    map.set(row.customerId, {
      bookingCount: Number(row.totalCount),
      activeBookingCount: Number(row.activeCount),
      lastBookingAt: row.lastBookingAt ? new Date(row.lastBookingAt).toISOString() : null,
      totalSpent: Number(row.totalSpent ?? 0),
    });
  }
  return map;
}

/**
 * Segment membership is computed from real booking data, never stored —
 * these are the exact, coded definitions (not left to interpretation):
 *  - never_booked: zero bookings of any status
 *  - has_booked: at least one booking of any status
 *  - repeat: at least 2 non-cancelled/rejected bookings
 *  - recent: most recent booking (any status) within the last 90 days
 *  - dormant: has booked before, but not in the last 180 days
 */
async function resolveSegmentCustomerIds(acentaId: string, segment: CustomerSegment): Promise<Set<string> | null> {
  if (segment === "all") return null;

  const [allCustomers, stats] = await Promise.all([
    Customer.findAll({ where: { acentaId }, attributes: ["id"], raw: true }),
    computeBookingStats(acentaId),
  ]);

  const now = Date.now();
  const recentCutoff = now - RECENT_BOOKING_DAYS * 24 * 60 * 60 * 1000;
  const dormantCutoff = now - DORMANT_BOOKING_DAYS * 24 * 60 * 60 * 1000;

  const matched = new Set<string>();
  for (const { id } of allCustomers as unknown as { id: string }[]) {
    const s = stats.get(id);
    switch (segment) {
      case "never_booked":
        if (!s) matched.add(id);
        break;
      case "has_booked":
        if (s) matched.add(id);
        break;
      case "repeat":
        if (s && s.activeBookingCount >= 2) matched.add(id);
        break;
      case "recent":
        if (s?.lastBookingAt && new Date(s.lastBookingAt).getTime() >= recentCutoff) matched.add(id);
        break;
      case "dormant":
        if (s?.lastBookingAt && new Date(s.lastBookingAt).getTime() < dormantCutoff) matched.add(id);
        break;
    }
  }
  return matched;
}

export interface CustomerListFilters {
  search?: string;
  segment?: CustomerSegment;
  tag?: string;
}

export interface CustomerListItem {
  customer: Customer;
  stats: CustomerBookingStats;
  nextFollowUpAt: string | null;
}

export interface PaginatedCustomers {
  items: CustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
}

const MAX_PAGE_SIZE = 100;

/**
 * Server-side search + segment/tag filter + pagination — the dashboard list
 * never loads the full customer table to filter client-side.
 */
export async function listCustomersPaginated(
  acentaId: string,
  filters: CustomerListFilters,
  page: number,
  pageSize: number
): Promise<PaginatedCustomers> {
  const where: Record<string | symbol, unknown> = { acentaId };

  const search = filters.search?.trim();
  if (search) {
    const term = `%${search}%`;
    where[Op.or as unknown as string] = [
      { firstName: { [Op.iLike]: term } },
      { lastName: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
      { phone: { [Op.iLike]: term } },
    ];
  }

  if (filters.tag) {
    where.tags = { [Op.contains]: [filters.tag] };
  }

  if (filters.segment && filters.segment !== "all") {
    const ids = await resolveSegmentCustomerIds(acentaId, filters.segment);
    if (ids) {
      where.id = { [Op.in]: Array.from(ids) };
    }
  }

  const safePage = Math.max(1, Math.floor(page) || 1);
  const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize) || 20));

  const { rows, count } = await Customer.findAndCountAll({
    where: where as WhereOptions,
    order: [["createdAt", "DESC"]],
    limit: safePageSize,
    offset: (safePage - 1) * safePageSize,
  });

  const customerIds = rows.map((c) => c.id);
  const [stats, followUps] = await Promise.all([
    computeBookingStats(acentaId, customerIds),
    customerIds.length === 0
      ? []
      : ((await CustomerTask.findAll({
          attributes: ["customerId", [sequelize.fn("MIN", sequelize.col("due_at")), "nextFollowUpAt"]],
          where: { acentaId, customerId: customerIds, status: "pending" },
          group: ["customerId"],
          raw: true,
        })) as unknown as { customerId: string; nextFollowUpAt: string }[]),
  ]);
  const followUpMap = new Map(followUps.map((f) => [f.customerId, f.nextFollowUpAt]));

  return {
    items: rows.map((customer) => ({
      customer,
      stats: stats.get(customer.id) ?? {
        bookingCount: 0,
        activeBookingCount: 0,
        lastBookingAt: null,
        totalSpent: 0,
      },
      nextFollowUpAt: followUpMap.get(customer.id)
        ? new Date(followUpMap.get(customer.id)!).toISOString()
        : null,
    })),
    total: count,
    page: safePage,
    pageSize: safePageSize,
  };
}

export async function getSegmentCounts(acentaId: string): Promise<Record<CustomerSegment, number>> {
  const total = await Customer.count({ where: { acentaId } });
  const segments: CustomerSegment[] = ["never_booked", "has_booked", "repeat", "recent", "dormant"];
  const counts = await Promise.all(segments.map((s) => resolveSegmentCustomerIds(acentaId, s)));

  const result: Record<CustomerSegment, number> = { all: total, never_booked: 0, has_booked: 0, repeat: 0, recent: 0, dormant: 0 };
  segments.forEach((segment, index) => {
    result[segment] = counts[index]?.size ?? 0;
  });
  return result;
}

export interface CustomerDetail {
  customer: Customer;
  bookings: (Booking & { tour: Tour | null; departure: TourDeparture | null; customer: Customer })[];
  stats: CustomerBookingStats;
  nextFollowUpAt: string | null;
}

/** Tenant-scoped — a customer and their booking history never resolve for
 * another agency's id, even if the customer id itself is guessed correctly. */
export async function getCustomerDetail(acentaId: string, customerId: string): Promise<CustomerDetail | null> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) return null;

  const [bookings, statsMap, nextTask] = await Promise.all([
    Booking.findAll({
      where: { customerId, acentaId },
      include: [
        { model: Tour, as: "tour", attributes: ["id", "name"] },
        { model: TourDeparture, as: "departure" },
      ],
      order: [["createdAt", "DESC"]],
    }),
    computeBookingStats(acentaId, [customerId]),
    CustomerTask.findOne({
      where: { acentaId, customerId, status: "pending" },
      order: [["dueAt", "ASC"]],
    }),
  ]);

  const bookingsWithCustomer = bookings.map((booking) => Object.assign(booking, { customer }));

  return {
    customer,
    bookings: bookingsWithCustomer as CustomerDetail["bookings"],
    stats: statsMap.get(customerId) ?? { bookingCount: 0, activeBookingCount: 0, lastBookingAt: null, totalSpent: 0 },
    nextFollowUpAt: nextTask ? nextTask.dueAt.toISOString() : null,
  };
}

interface CreateCustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  city: string | null;
  tags: string[];
}

export async function createCustomer(acentaId: string, input: CreateCustomerInput): Promise<Customer> {
  try {
    return await Customer.create({
      acentaId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      city: input.city,
      tags: input.tags,
      source: "manual",
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new AppError("Bu e-posta adresi ile kayıtlı bir müşteri zaten var.", 409);
    }
    throw err;
  }
}

interface UpdateCustomerInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  city?: string | null;
  tags?: string[];
}

/** Editing contact info never touches bookings — the foreign key is the
 * customer's immutable id, never their email/phone, so past reservations
 * stay correctly attached no matter how the profile changes afterward. */
export async function updateCustomer(
  acentaId: string,
  customerId: string,
  input: UpdateCustomerInput
): Promise<Customer | null> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) return null;

  if (input.firstName !== undefined) customer.firstName = input.firstName;
  if (input.lastName !== undefined) customer.lastName = input.lastName;
  if (input.email !== undefined) customer.email = input.email;
  if (input.phone !== undefined) customer.phone = input.phone;
  if (input.city !== undefined) customer.city = input.city;
  if (input.tags !== undefined) customer.tags = input.tags;

  try {
    await customer.save();
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new AppError("Bu e-posta adresi ile kayıtlı başka bir müşteri var.", 409);
    }
    throw err;
  }

  return customer;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export interface DuplicateMatch {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  matchedOn: "email" | "phone";
}

/**
 * Pre-submit duplicate warning — never auto-merges (two different people can
 * legitimately share a landline). The frontend shows this as a "this might
 * already exist" prompt before creating a new customer; the email side is
 * additionally hard-enforced by the DB unique index regardless.
 */
export async function checkDuplicate(
  acentaId: string,
  input: { email?: string; phone?: string }
): Promise<DuplicateMatch[]> {
  const matches: DuplicateMatch[] = [];

  if (input.email) {
    const byEmail = await Customer.findOne({ where: { acentaId, email: input.email } });
    if (byEmail) {
      matches.push({
        id: byEmail.id,
        firstName: byEmail.firstName,
        lastName: byEmail.lastName,
        email: byEmail.email,
        phone: byEmail.phone,
        matchedOn: "email",
      });
    }
  }

  if (input.phone) {
    const normalized = normalizePhone(input.phone);
    if (normalized.length >= 7) {
      const candidates = await Customer.findAll({ where: { acentaId, phone: { [Op.ne]: null } } });
      for (const candidate of candidates) {
        if (candidate.phone && normalizePhone(candidate.phone) === normalized && !matches.some((m) => m.id === candidate.id)) {
          matches.push({
            id: candidate.id,
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            email: candidate.email,
            phone: candidate.phone,
            matchedOn: "phone",
          });
        }
      }
    }
  }

  return matches;
}

/** Used by customer-auth.service.ts when a portal account is created — sets
 * source once, at genuine row creation, never when claiming an existing
 * passwordless row (that row's original source is left untouched). */
export function defaultPortalSource(): CustomerSource {
  return "website";
}
