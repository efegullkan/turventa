import { randomBytes } from "crypto";
import { Op, UniqueConstraintError, WhereOptions } from "sequelize";
import {
  Booking,
  BookingPayment,
  BookingStatusHistory,
  Campaign,
  Customer,
  DiscountCode,
  Tour,
  TourDeparture,
} from "../models";
import type { BookingStatus } from "../models/booking.model";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";
import { computeTotalPrice } from "../utils/money";
import { findPublicBySlug } from "./agencies.service";
import { assertValidTransition, STATUS_LABELS_TR } from "./booking-transitions";
import { lockDepartureForBooking } from "./tour-departures.service";
import { createNotification } from "./notifications.service";
import { logSystemActivity } from "./customer-activities.service";
import { formatDate } from "../utils/format-date";
import { sendBookingRequestEmails, sendBookingStatusEmail } from "./booking-emails.service";
import {
  findAutoApplicableCampaignForTour,
  recordDiscountUsage,
  resolveAndLockDiscount,
  reinstateDiscountUsageForBooking,
  reverseDiscountUsageForBooking,
} from "./discounts.service";
import { recordBookingSuccess, resolveSessionUtm } from "./analytics.service";

export type BookingWithRelations = Booking & {
  tour: Tour | null;
  customer: Customer | null;
  departure?: TourDeparture | null;
  campaign?: Campaign | null;
  discountCode?: DiscountCode | null;
};

const DEPARTURE_INCLUDE = { model: TourDeparture, as: "departure" as const };
const TOUR_SUMMARY_INCLUDE = { model: Tour, as: "tour" as const, attributes: ["id", "name"] };
const CUSTOMER_SUMMARY_INCLUDE = {
  model: Customer,
  as: "customer" as const,
  attributes: ["id", "firstName", "lastName", "email", "phone"],
};

export interface BookingListFilters {
  search?: string;
  status?: BookingStatus;
  dateFrom?: string;
  dateTo?: string;
  departureId?: string;
}

function buildBookingWhere(acentaId: string, filters: BookingListFilters): WhereOptions {
  const where: Record<string | symbol, unknown> = { acentaId };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.departureId) {
    where.departureId = filters.departureId;
  }

  if (filters.dateFrom || filters.dateTo) {
    const range: Record<symbol, Date> = {};
    if (filters.dateFrom) range[Op.gte] = new Date(`${filters.dateFrom}T00:00:00.000Z`);
    if (filters.dateTo) range[Op.lte] = new Date(`${filters.dateTo}T23:59:59.999Z`);
    where.createdAt = range;
  }

  const search = filters.search?.trim();
  if (search) {
    const term = `%${search}%`;
    where[Op.or as unknown as string] = [
      { reference: { [Op.iLike]: term } },
      { "$customer.first_name$": { [Op.iLike]: term } },
      { "$customer.last_name$": { [Op.iLike]: term } },
      { "$tour.name$": { [Op.iLike]: term } },
    ];
  }

  return where as WhereOptions;
}

export interface PaginatedBookings {
  items: BookingWithRelations[];
  total: number;
  page: number;
  pageSize: number;
}

// 500 doubles as a pragmatic "give me effectively everything" size for the
// dashboard overview's aggregate stats, which fetch a single large page
// rather than walking all pages — a dedicated server-side aggregation
// endpoint would be the correct next step if booking volume outgrows this.
const MAX_PAGE_SIZE = 500;

/**
 * Server-side filtered, searched and paginated booking list — the dashboard
 * list page never loads the full table to filter client-side. Search spans
 * the reference code, customer name and tour name; filtering by status and
 * a creation-date range are independent and combine with search via AND.
 */
export async function listBookingsPaginated(
  acentaId: string,
  filters: BookingListFilters,
  page: number,
  pageSize: number
): Promise<PaginatedBookings> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize) || 20));

  const { rows, count } = await Booking.findAndCountAll({
    where: buildBookingWhere(acentaId, filters),
    include: [TOUR_SUMMARY_INCLUDE, CUSTOMER_SUMMARY_INCLUDE, DEPARTURE_INCLUDE],
    order: [["createdAt", "DESC"]],
    limit: safePageSize,
    offset: (safePage - 1) * safePageSize,
    subQuery: false,
  });

  return {
    items: rows as BookingWithRelations[],
    total: count as unknown as number,
    page: safePage,
    pageSize: safePageSize,
  };
}

/** Hard cap on CSV export rows — a deliberate safety bound rather than
 * loading an unbounded result set into memory in one go. */
const CSV_EXPORT_MAX_ROWS = 5000;

export async function listBookingsForExport(
  acentaId: string,
  filters: BookingListFilters
): Promise<BookingWithRelations[]> {
  const bookings = await Booking.findAll({
    where: buildBookingWhere(acentaId, filters),
    include: [TOUR_SUMMARY_INCLUDE, CUSTOMER_SUMMARY_INCLUDE, DEPARTURE_INCLUDE],
    order: [["createdAt", "DESC"]],
    limit: CSV_EXPORT_MAX_ROWS,
    subQuery: false,
  });
  return bookings as BookingWithRelations[];
}

export interface BookingDetail {
  booking: BookingWithRelations;
  statusHistory: BookingStatusHistory[];
  payments: BookingPayment[];
}

/** Full detail for the booking detail page — tenant-scoped, includes the
 * full tour/customer/departure records (not the list's trimmed summaries)
 * plus the status-change and payment history. */
export async function getBookingDetail(acentaId: string, bookingId: string): Promise<BookingDetail | null> {
  const booking = await Booking.findOne({
    where: { id: bookingId, acentaId },
    include: [
      { model: Tour, as: "tour" },
      { model: Customer, as: "customer" },
      DEPARTURE_INCLUDE,
      { model: Campaign, as: "campaign" },
      { model: DiscountCode, as: "discountCode" },
    ],
  });
  if (!booking) return null;

  const [statusHistory, payments] = await Promise.all([
    BookingStatusHistory.findAll({
      where: { bookingId, acentaId },
      order: [["createdAt", "DESC"]],
    }),
    BookingPayment.findAll({
      where: { bookingId, acentaId },
      order: [["createdAt", "DESC"]],
    }),
  ]);

  return { booking: booking as BookingWithRelations, statusHistory, payments };
}

/**
 * Public lookup for the "Rezervasyonlarım" flow: a visitor who already has a
 * reference code (shown once at booking time) can check its status. Scoped
 * by agencySlug so a reference only resolves under the storefront it was
 * made on. The reference itself is the only credential — unguessable (40
 * bits from a random charset) rather than a sequential id, which is the
 * tradeoff that makes a codeless lookup acceptable here. Agency-internal
 * notes, status history and payment records are deliberately never exposed
 * through this path (see serializePublicBookingLookup).
 */
export async function findPublicBookingByReference(
  agencySlug: string,
  reference: string
): Promise<BookingWithRelations | null> {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) return null;

  const booking = await Booking.findOne({
    where: { reference: reference.trim().toUpperCase(), acentaId: agency.id },
    include: [{ model: Tour, as: "tour" }, DEPARTURE_INCLUDE],
  });
  if (!booking) return null;

  return booking as BookingWithRelations;
}

interface CreateBookingInput {
  tourId: string;
  departureId: string;
  customerId: string;
  adultCount: number;
  childCount: number;
  status: BookingStatus;
  idempotencyKey?: string | null;
}

function validateCounts(adultCount: number, childCount: number): number {
  if (!Number.isInteger(adultCount) || adultCount < 1) {
    throw new AppError("Geçerli bir yetişkin sayısı giriniz.", 422);
  }
  if (!Number.isInteger(childCount) || childCount < 0) {
    throw new AppError("Geçerli bir çocuk sayısı giriniz.", 422);
  }
  return adultCount + childCount;
}

/** A departure's trip has already started — no new booking, dashboard or
 * public, should be placed against it. Compared as plain ISO date strings
 * since startDate is stored DATEONLY. */
function assertDepartureNotPast(startDate: string): void {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (startDate < todayIso) {
    throw new AppError("Bu kalkış tarihi geçmişte kaldığı için yeni rezervasyon oluşturulamaz.", 409);
  }
}

/** Best-effort notification — a failure here must never surface as a
 * booking failure, since the booking itself already succeeded. */
async function notifyDepartureFull(acentaId: string, tourName: string, departure: TourDeparture): Promise<void> {
  try {
    await createNotification(acentaId, {
      type: "departure_full",
      title: "Kalkış doldu",
      message: `${tourName} — ${formatDate(departure.startDate)} tarihli kalkış tamamen doldu.`,
      link: "/dashboard/calendar",
    });
  } catch {
    // Notification delivery is not part of the booking's contract.
  }
}

/** Best-effort, same contract as notifyDepartureFull/notifyBookingRequest —
 * the CRM activity timeline is a side effect of a booking, never a reason
 * for the booking itself to fail. */
async function logActivitySafely(
  acentaId: string,
  customerId: string,
  type: Parameters<typeof logSystemActivity>[2],
  title: string,
  description: string
): Promise<void> {
  try {
    await logSystemActivity(acentaId, customerId, type, title, description);
  } catch {
    // Non-fatal — see comment above.
  }
}

async function notifyBookingRequest(
  acentaId: string,
  tourName: string,
  booking: BookingWithRelations
): Promise<void> {
  try {
    await createNotification(acentaId, {
      type: "booking_request",
      title: "Yeni rezervasyon talebi",
      message: `${tourName} için ${booking.participantCount} kişilik yeni bir talep geldi (${booking.reference}).`,
      link: `/dashboard/bookings/${booking.id}`,
    });
  } catch {
    // Notification delivery is not part of the booking's contract.
  }
}

/**
 * Looks up a prior booking made with the same (customerId, idempotencyKey)
 * pair, if any — used to make a retried booking request a no-op replay
 * instead of a duplicate. Scoped by customerId (not just the raw key) so one
 * customer's key can never collide with another's.
 */
async function findIdempotentBooking(
  customerId: string,
  idempotencyKey: string | null | undefined
): Promise<BookingWithRelations | null> {
  if (!idempotencyKey) return null;
  const existing = await Booking.findOne({
    where: { customerId, idempotencyKey },
    include: [TOUR_SUMMARY_INCLUDE, CUSTOMER_SUMMARY_INCLUDE, DEPARTURE_INCLUDE],
  });
  return existing as BookingWithRelations | null;
}

export async function createBooking(
  acentaId: string,
  input: CreateBookingInput
): Promise<BookingWithRelations> {
  const tour = await Tour.findOne({ where: { id: input.tourId, acentaId } });
  if (!tour) {
    throw new AppError("Tur bulunamadı.", 404);
  }

  const customer = await Customer.findOne({ where: { id: input.customerId, acentaId } });
  if (!customer) {
    throw new AppError("Müşteri bulunamadı.", 404);
  }

  const replay = await findIdempotentBooking(input.customerId, input.idempotencyKey);
  if (replay) return replay;

  const participantCount = validateCounts(input.adultCount, input.childCount);
  const reference = await generateUniqueReference();

  let booking: BookingWithRelations;
  let justFilledUp = false;
  try {
    booking = await sequelize.transaction(async (transaction) => {
      const locked = await lockDepartureForBooking(input.departureId, transaction);
      if (!locked || locked.departure.tourId !== tour.id) {
        throw new AppError("Kalkış tarihi bulunamadı.", 404);
      }
      if (locked.departure.status === "cancelled") {
        throw new AppError("Bu kalkış iptal edildiği için yeni rezervasyon eklenemez.", 409);
      }
      assertDepartureNotPast(locked.departure.startDate);
      if (locked.remainingCapacity < participantCount) {
        throw new AppError(
          `Kontenjan yetersiz. Bu tarih için en fazla ${Math.max(0, locked.remainingCapacity)} kişilik yer var.`,
          409
        );
      }
      justFilledUp = locked.remainingCapacity - participantCount <= 0;

      const totalPrice = computeTotalPrice(
        locked.departure.adultPrice,
        locked.departure.childPrice,
        input.adultCount,
        input.childCount
      );

      const createdBooking = await Booking.create(
        {
          acentaId,
          tourId: input.tourId,
          departureId: input.departureId,
          customerId: input.customerId,
          participantCount,
          adultCount: input.adultCount,
          childCount: input.childCount,
          adultPriceSnapshot: locked.departure.adultPrice,
          childPriceSnapshot: locked.departure.childPrice,
          totalPrice,
          currency: tour.currency,
          status: input.status,
          reference,
          source: "dashboard",
          idempotencyKey: input.idempotencyKey ?? null,
        },
        { transaction }
      );

      await BookingStatusHistory.create(
        {
          acentaId,
          bookingId: createdBooking.id,
          fromStatus: null,
          toStatus: input.status,
          note: null,
          changedByUserId: null,
        },
        { transaction }
      );

      return Object.assign(createdBooking, { tour, customer, departure: locked.departure });
    });
  } catch (err) {
    // Two requests sharing the same idempotency key raced past the earlier
    // findIdempotentBooking check — the unique index is the real guard
    // against a duplicate; losing that race just means replaying the
    // winner's booking instead of erroring out.
    if (err instanceof UniqueConstraintError) {
      const existing = await findIdempotentBooking(input.customerId, input.idempotencyKey);
      if (existing) return existing;
    }
    throw err;
  }

  if (justFilledUp) {
    await notifyDepartureFull(acentaId, tour.name, booking.departure!);
  }

  await logActivitySafely(
    acentaId,
    input.customerId,
    "booking_created",
    "Rezervasyon oluşturuldu",
    `${tour.name} — ${booking.participantCount} kişi, ${booking.reference} (acente paneli)`
  );

  return booking;
}

interface TransitionInput {
  status: BookingStatus;
  note: string | null;
  userId: string;
}

/**
 * The single place booking status changes happen. Validates the transition
 * against the centralized rule table (booking-transitions.ts), re-checks
 * departure capacity when reinstating a cancelled booking, and records the
 * change in booking_status_history. A no-op (same status) still succeeds
 * but writes no history row.
 */
export async function transitionBookingStatus(
  acentaId: string,
  bookingId: string,
  input: TransitionInput
): Promise<BookingWithRelations | null> {
  let fromStatusForLog: BookingStatus | null = null;

  const booking = await sequelize.transaction(async (transaction) => {
    const booking = await Booking.findOne({
      where: { id: bookingId, acentaId },
      include: [TOUR_SUMMARY_INCLUDE, CUSTOMER_SUMMARY_INCLUDE, DEPARTURE_INCLUDE],
      transaction,
    });
    if (!booking) return null;

    assertValidTransition(booking.status, input.status);
    if (booking.status === input.status) {
      return booking as BookingWithRelations;
    }

    // Re-validate capacity only when reinstating a previously-cancelled
    // booking (the one transition that can newly consume capacity) — every
    // other transition either keeps the same seats held or releases them.
    if (booking.status === "cancelled" && input.status === "confirmed" && booking.departureId) {
      const locked = await lockDepartureForBooking(booking.departureId, transaction);
      if (locked && locked.remainingCapacity < booking.participantCount) {
        throw new AppError(
          `Bu rezervasyon tekrar onaylanamaz: kalkış tarihinde yeterli kontenjan kalmadı (${Math.max(0, locked.remainingCapacity)} kişilik yer var).`,
          409
        );
      }
    }

    // A discount's usage slot is released the moment its booking is
    // cancelled, and re-claimed (with the same limits re-checked — it may
    // have been taken by someone else in the meantime) only on the one
    // reinstatement path, mirroring the capacity rule just above.
    if (input.status === "cancelled") {
      await reverseDiscountUsageForBooking(booking.id, transaction);
    } else if (booking.status === "cancelled" && input.status === "confirmed") {
      await reinstateDiscountUsageForBooking(booking.id, transaction);
    }

    const fromStatus = booking.status;
    booking.status = input.status;
    await booking.save({ transaction });

    await BookingStatusHistory.create(
      {
        acentaId,
        bookingId: booking.id,
        fromStatus,
        toStatus: input.status,
        note: input.note,
        changedByUserId: input.userId,
      },
      { transaction }
    );

    fromStatusForLog = fromStatus;
    return booking as BookingWithRelations;
  });

  if (booking && fromStatusForLog) {
    const tourName = booking.tour?.name ?? "Tur";
    await logActivitySafely(
      acentaId,
      booking.customerId,
      "booking_status_changed",
      "Rezervasyon durumu değişti",
      `${tourName} — ${STATUS_LABELS_TR[fromStatusForLog]} → ${STATUS_LABELS_TR[booking.status]} (${booking.reference})`
    );
    await sendBookingStatusEmail(acentaId, booking);
  }

  return booking;
}

interface AddPaymentInput {
  type: "payment" | "refund";
  amount: number;
  note: string | null;
  userId: string;
}

/**
 * Manual payment/refund bookkeeping — not a payment gateway. The agency
 * tells the system what they've collected outside of Turventa (cash, bank
 * transfer, etc.); this just keeps an auditable ledger and a running total
 * in sync. A payment can't push collected above the booking's total, and a
 * refund can't exceed what's been collected so far.
 */
export async function addBookingPayment(
  acentaId: string,
  bookingId: string,
  input: AddPaymentInput
): Promise<BookingWithRelations | null> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new AppError("Geçerli bir tutar giriniz.", 422);
  }

  return sequelize.transaction(async (transaction) => {
    // Postgres refuses FOR UPDATE on a query with LEFT JOINs to nullable
    // relations (departure_id can be null) — lock the bare row first, then
    // reload with the includes needed for the response.
    const lockedBooking = await Booking.findOne({
      where: { id: bookingId, acentaId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!lockedBooking) return null;

    const booking = (await Booking.findOne({
      where: { id: bookingId, acentaId },
      include: [TOUR_SUMMARY_INCLUDE, CUSTOMER_SUMMARY_INCLUDE, DEPARTURE_INCLUDE],
      transaction,
    })) as BookingWithRelations;

    const currentCollected = Number(booking.collectedAmount);
    const totalPrice = Number(booking.totalPrice);

    const nextCollected =
      input.type === "payment" ? currentCollected + input.amount : currentCollected - input.amount;

    if (nextCollected < 0) {
      throw new AppError("İade tutarı, o ana kadar tahsil edilen tutarı aşamaz.", 422);
    }
    if (nextCollected > totalPrice) {
      throw new AppError("Tahsil edilen tutar, rezervasyon toplamını aşamaz.", 422);
    }

    await BookingPayment.create(
      {
        acentaId,
        bookingId: booking.id,
        type: input.type,
        amount: input.amount,
        note: input.note,
        createdByUserId: input.userId,
      },
      { transaction }
    );

    booking.collectedAmount = nextCollected;
    booking.paymentStatus =
      nextCollected <= 0 ? "unpaid" : nextCollected >= totalPrice ? "paid" : "partial";
    await booking.save({ transaction });

    return booking as BookingWithRelations;
  });
}

const REFERENCE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I — avoids visual ambiguity

function randomReferenceSuffix(): string {
  const bytes = randomBytes(8);
  let suffix = "";
  for (const byte of bytes) {
    suffix += REFERENCE_CHARSET[byte % REFERENCE_CHARSET.length];
  }
  return suffix;
}

async function generateUniqueReference(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const reference = `TRV-${randomReferenceSuffix()}`;
    const existing = await Booking.findOne({ where: { reference } });
    if (!existing) return reference;
  }
  throw new AppError("Rezervasyon referansı üretilemedi, lütfen tekrar deneyin.", 500);
}

export interface PublicBookingInput {
  agencySlug: string;
  tourSlug: string;
  departureId: string;
  /** The authenticated customer placing this request — resolved and
   * tenant-verified by requireCustomerAuth before this ever runs, never
   * taken from the request body. Booking without an account isn't possible. */
  customerId: string;
  adultCount: number;
  childCount: number;
  notes: string | null;
  /** Client-generated, one per booking-form submission. A double-click or a
   * retried network request replays the same key and gets back the original
   * booking instead of creating a second one — see findIdempotentBooking. */
  idempotencyKey?: string | null;
  /** User-entered, explicit discount code — takes precedence over any
   * auto-applicable campaign for this tour. Never trusted at face value:
   * re-validated and re-priced entirely server-side (discounts.service.ts). */
  discountCode?: string | null;
  /** The anonymous analytics session id, purely for attribution (UTM
   * snapshot + the server-generated booking_success event) — never used for
   * authentication or to look up another session's data. */
  sessionId?: string | null;
}

/**
 * Creates a `pending` booking from the agency's public storefront, for a
 * signed-in customer only (see requireCustomerAuth). The agency and tour are
 * resolved and re-validated entirely server-side from the URL slugs, so
 * nothing from the request body can redirect the booking to another
 * agency's tour/customer/departure records. Capacity is checked and
 * reserved atomically: the departure row is locked for the duration of the
 * transaction (`SELECT ... FOR UPDATE`), so two requests racing for the
 * last seats can't both succeed.
 */
export async function createPublicBooking(input: PublicBookingInput): Promise<BookingWithRelations> {
  const participantCount = validateCounts(input.adultCount, input.childCount);

  const agency = await findPublicBySlug(input.agencySlug);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  const customer = await Customer.findOne({ where: { id: input.customerId, acentaId: agency.id } });
  if (!customer) {
    throw new AppError("Hesap bulunamadı.", 404);
  }

  const tour = await Tour.findOne({
    where: { slug: input.tourSlug, acentaId: agency.id, status: "published" },
  });
  if (!tour) {
    throw new AppError("Tur bulunamadı veya şu anda yayında değil.", 404);
  }

  const replay = await findIdempotentBooking(input.customerId, input.idempotencyKey);
  if (replay) return replay;

  const reference = await generateUniqueReference();
  const utm = await resolveSessionUtm(agency.id, input.sessionId ?? null);

  // No code entered — look up the campaign that would silently apply (same
  // candidate the tour page itself displayed). Just a candidate id at this
  // point; resolveAndLockDiscount below re-validates it fully, under lock,
  // inside the transaction before it's trusted for anything.
  const autoCampaign = input.discountCode ? null : await findAutoApplicableCampaignForTour(agency.id, tour.id);

  let booking: BookingWithRelations;
  let justFilledUp = false;
  let appliedDiscount: Awaited<ReturnType<typeof resolveAndLockDiscount>> = null;
  try {
    booking = await sequelize.transaction(async (transaction) => {
      const locked = await lockDepartureForBooking(input.departureId, transaction);
      if (!locked || locked.departure.tourId !== tour.id || locked.departure.status !== "active") {
        throw new AppError("Seçilen kalkış tarihi artık geçerli değil.", 404);
      }
      assertDepartureNotPast(locked.departure.startDate);
      if (locked.remainingCapacity < participantCount) {
        throw new AppError(
          `Kontenjan yetersiz. Bu tarih için en fazla ${Math.max(0, locked.remainingCapacity)} kişilik yer var.`,
          409
        );
      }
      justFilledUp = locked.remainingCapacity - participantCount <= 0;

      const subtotal = computeTotalPrice(
        locked.departure.adultPrice,
        locked.departure.childPrice,
        input.adultCount,
        input.childCount
      );

      appliedDiscount = await resolveAndLockDiscount(
        {
          acentaId: agency.id,
          tourId: tour.id,
          subtotal,
          customerId: customer.id,
          code: input.discountCode ?? null,
          campaignId: autoCampaign?.id ?? null,
        },
        transaction
      );

      const totalPrice = appliedDiscount ? appliedDiscount.amountAfterDiscount : subtotal;
      const discountAmount = appliedDiscount ? appliedDiscount.discountAmount : 0;

      const createdBooking = await Booking.create(
        {
          acentaId: agency.id,
          tourId: tour.id,
          departureId: input.departureId,
          customerId: customer.id,
          status: "pending",
          participantCount,
          adultCount: input.adultCount,
          childCount: input.childCount,
          adultPriceSnapshot: locked.departure.adultPrice,
          childPriceSnapshot: locked.departure.childPrice,
          totalPrice,
          currency: tour.currency,
          reference,
          source: "public_website",
          notes: input.notes,
          idempotencyKey: input.idempotencyKey ?? null,
          campaignId: appliedDiscount?.campaign.id ?? null,
          discountCodeId: appliedDiscount?.discountCode?.id ?? null,
          discountAmount,
          utmSource: utm.utmSource,
          utmMedium: utm.utmMedium,
          utmCampaign: utm.utmCampaign,
          analyticsSessionId: input.sessionId ?? null,
        },
        { transaction }
      );

      if (appliedDiscount) {
        await recordDiscountUsage(
          {
            acentaId: agency.id,
            campaignId: appliedDiscount.campaign.id,
            discountCodeId: appliedDiscount.discountCode?.id ?? null,
            bookingId: createdBooking.id,
            customerId: customer.id,
            amountBeforeDiscount: appliedDiscount.amountBeforeDiscount,
            discountAmount: appliedDiscount.discountAmount,
            amountAfterDiscount: appliedDiscount.amountAfterDiscount,
          },
          transaction
        );
      }

      await BookingStatusHistory.create(
        {
          acentaId: agency.id,
          bookingId: createdBooking.id,
          fromStatus: null,
          toStatus: "pending",
          note: null,
          changedByUserId: null,
        },
        { transaction }
      );

      return Object.assign(createdBooking, { tour, customer, departure: locked.departure });
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      const existing = await findIdempotentBooking(input.customerId, input.idempotencyKey);
      if (existing) return existing;
    }
    throw err;
  }

  await notifyBookingRequest(agency.id, tour.name, booking);
  await sendBookingRequestEmails(agency, booking);
  if (justFilledUp) {
    await notifyDepartureFull(agency.id, tour.name, booking.departure!);
  }
  await logActivitySafely(
    agency.id,
    customer.id,
    "booking_created",
    "Rezervasyon oluşturuldu",
    `${tour.name} — ${booking.participantCount} kişi, ${booking.reference} (web sitesi)`
  );
  await recordBookingSuccess({
    acentaId: agency.id,
    sessionId: input.sessionId ?? null,
    tourId: tour.id,
    campaignId: booking.campaignId,
    discountCodeId: booking.discountCodeId,
    bookingId: booking.id,
    utmSource: booking.utmSource,
    utmMedium: booking.utmMedium,
    utmCampaign: booking.utmCampaign,
  });

  return booking;
}
