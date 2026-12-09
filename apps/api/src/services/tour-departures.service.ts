import { Transaction } from "sequelize";
import { Booking, Tour, TourDeparture } from "../models";
import type { TourDepartureStatus } from "../models/tour-departure.model";
import { sequelize } from "../config/database";
import { AppError } from "../utils/app-error";
import { findPublicBySlug } from "./agencies.service";

/** Statuses whose participant count still holds a seat against capacity —
 * everything except `cancelled`, which releases its seats immediately. */
const CAPACITY_HOLDING_STATUSES = ["pending", "confirmed", "completed"];

export interface TourDepartureWithAvailability extends TourDeparture {
  bookedCount: number;
  remainingCapacity: number;
}

async function attachAvailability(
  departures: TourDeparture[]
): Promise<TourDepartureWithAvailability[]> {
  if (departures.length === 0) return [];

  const sums = await Booking.findAll({
    attributes: [
      "departureId",
      [sequelize.fn("COALESCE", sequelize.fn("SUM", sequelize.col("participant_count")), 0), "booked"],
    ],
    where: {
      departureId: departures.map((d) => d.id),
      status: CAPACITY_HOLDING_STATUSES,
    },
    group: ["departureId"],
    raw: true,
  });

  const bookedByDeparture = new Map<string, number>();
  for (const row of sums as unknown as { departureId: string; booked: string }[]) {
    bookedByDeparture.set(row.departureId, Number(row.booked));
  }

  return departures.map((departure) => {
    const bookedCount = bookedByDeparture.get(departure.id) ?? 0;
    return Object.assign(departure, {
      bookedCount,
      remainingCapacity: Math.max(0, departure.capacity - bookedCount),
    });
  });
}

export async function listDeparturesForTour(
  acentaId: string,
  tourId: string
): Promise<TourDepartureWithAvailability[] | null> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return null;

  const departures = await TourDeparture.findAll({
    where: { tourId },
    order: [["startDate", "ASC"]],
  });

  return attachAvailability(departures);
}

export async function listActivePublicDeparturesForTour(
  agencySlug: string,
  tourSlug: string
): Promise<TourDepartureWithAvailability[] | null> {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) return null;

  const tour = await Tour.findOne({
    where: { slug: tourSlug, acentaId: agency.id, status: "published" },
  });
  if (!tour) return null;

  // "inactive" means the agency hasn't published this date yet (draft), so it
  // stays hidden. "active" and "cancelled" are both shown — a sold-out or
  // cancelled date is still real information for a visitor, just not
  // bookable; the frontend renders it disabled with an explicit label
  // instead of silently disappearing.
  const departures = await TourDeparture.findAll({
    where: { tourId: tour.id, status: ["active", "cancelled"] },
    order: [["startDate", "ASC"]],
  });

  return attachAvailability(departures);
}

interface DepartureInput {
  startDate: string;
  endDate: string;
  capacity: number;
  adultPrice: number;
  childPrice: number;
  status: TourDepartureStatus;
  meetingPoint: string | null;
}

function validateDepartureInput(input: DepartureInput): void {
  if (!input.startDate || !input.endDate) {
    throw new AppError("Başlangıç ve bitiş tarihi zorunludur.", 422);
  }
  if (new Date(input.endDate) < new Date(input.startDate)) {
    throw new AppError("Bitiş tarihi başlangıç tarihinden önce olamaz.", 422);
  }
  if (!Number.isInteger(input.capacity) || input.capacity < 1) {
    throw new AppError("Geçerli bir kontenjan giriniz.", 422);
  }
  if (!Number.isFinite(input.adultPrice) || input.adultPrice < 0) {
    throw new AppError("Geçerli bir yetişkin fiyatı giriniz.", 422);
  }
  if (!Number.isFinite(input.childPrice) || input.childPrice < 0) {
    throw new AppError("Geçerli bir çocuk fiyatı giriniz.", 422);
  }
}

export async function createDeparture(
  acentaId: string,
  tourId: string,
  input: DepartureInput
): Promise<TourDeparture | null> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return null;

  validateDepartureInput(input);

  return TourDeparture.create({
    tourId,
    startDate: input.startDate,
    endDate: input.endDate,
    capacity: input.capacity,
    adultPrice: input.adultPrice,
    childPrice: input.childPrice,
    status: input.status,
    meetingPoint: input.meetingPoint,
  });
}

export async function updateDeparture(
  acentaId: string,
  tourId: string,
  departureId: string,
  input: DepartureInput
): Promise<TourDepartureWithAvailability | null> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return null;

  const departure = await TourDeparture.findOne({ where: { id: departureId, tourId } });
  if (!departure) return null;

  validateDepartureInput(input);

  // Lowering capacity below what's already booked would silently create an
  // oversold departure — block it with a clear message instead.
  const [{ bookedCount }] = await attachAvailability([departure]);
  if (input.capacity < bookedCount) {
    throw new AppError(
      `Kontenjan, mevcut rezervasyonların altına (${bookedCount} kişi) düşürülemez.`,
      422
    );
  }

  departure.startDate = input.startDate;
  departure.endDate = input.endDate;
  departure.capacity = input.capacity;
  departure.adultPrice = input.adultPrice;
  departure.childPrice = input.childPrice;
  departure.status = input.status;
  departure.meetingPoint = input.meetingPoint;
  await departure.save();

  const [withAvailability] = await attachAvailability([departure]);
  return withAvailability;
}

/**
 * Cancelling keeps the departure (and every booking already made against
 * it) intact, just marks it so it stops accepting new bookings and shows as
 * "İptal Edildi" everywhere — the alternative to deleting when bookings
 * exist. Idempotent: cancelling an already-cancelled departure is a no-op.
 */
export async function cancelDeparture(
  acentaId: string,
  tourId: string,
  departureId: string
): Promise<TourDepartureWithAvailability | null> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return null;

  const departure = await TourDeparture.findOne({ where: { id: departureId, tourId } });
  if (!departure) return null;

  if (departure.status !== "cancelled") {
    departure.status = "cancelled";
    await departure.save();
  }

  const [withAvailability] = await attachAvailability([departure]);
  return withAvailability;
}

/**
 * Hard delete — only allowed when nothing has ever been booked against this
 * departure. Once a booking exists, cancelDeparture is the only way to stop
 * it from taking new reservations, so booking history never dangles a
 * foreign key to a deleted row.
 */
export async function deleteDeparture(
  acentaId: string,
  tourId: string,
  departureId: string
): Promise<"deleted" | "not_found" | "has_bookings"> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return "not_found";

  const departure = await TourDeparture.findOne({ where: { id: departureId, tourId } });
  if (!departure) return "not_found";

  const bookingCount = await Booking.count({ where: { departureId } });
  if (bookingCount > 0) return "has_bookings";

  await departure.destroy();
  return "deleted";
}

export type DepartureBucket = "upcoming" | "near_full" | "full" | "cancelled" | "past";

export interface AgencyDepartureRow extends TourDepartureWithAvailability {
  tourName: string;
  tourSlug: string;
  bucket: DepartureBucket;
}

// A departure within this many remaining seats of selling out is flagged as
// "near full" — matches the storefront's own low-availability badge
// (LOW_CAPACITY_THRESHOLD in available-departures.tsx / booking-cta.tsx) so
// the dashboard and the public site agree on what "almost full" means.
const NEAR_FULL_THRESHOLD = 5;

function computeBucket(departure: TourDepartureWithAvailability, todayIso: string): DepartureBucket {
  if (departure.status === "cancelled") return "cancelled";
  if (departure.endDate < todayIso) return "past";
  if (departure.remainingCapacity <= 0) return "full";
  if (departure.remainingCapacity <= NEAR_FULL_THRESHOLD) return "near_full";
  return "upcoming";
}

/**
 * Agency-wide departure feed for the dashboard's Tur Takvimi — every
 * departure across every one of this agency's tours, tenant-scoped the same
 * way every other listing here is (through the owning Tour's acentaId).
 * Bucketing happens in application code rather than SQL: agency departure
 * volumes are small enough that loading them all and classifying in memory
 * is simpler than per-bucket queries, and it keeps the single source of
 * truth for "what counts as near-full" in one place.
 */
export async function listDeparturesForAgency(
  acentaId: string,
  bucket?: DepartureBucket
): Promise<AgencyDepartureRow[]> {
  const departures = await TourDeparture.findAll({
    include: [{ model: Tour, as: "tour", where: { acentaId }, attributes: ["id", "name", "slug"] }],
    order: [["startDate", "ASC"]],
  });

  const withAvailability = await attachAvailability(departures);
  const todayIso = new Date().toISOString().slice(0, 10);

  const rows: AgencyDepartureRow[] = withAvailability.map((departure) => {
    const tour = (departure as unknown as { tour: { name: string; slug: string } }).tour;
    return Object.assign(departure, {
      tourName: tour.name,
      tourSlug: tour.slug,
      bucket: computeBucket(departure, todayIso),
    });
  });

  return bucket ? rows.filter((row) => row.bucket === bucket) : rows;
}

/**
 * Locks the departure row (SELECT ... FOR UPDATE) and returns it together
 * with its live remaining capacity, computed from the same transaction. Any
 * concurrent caller trying to book the same departure blocks until this
 * transaction commits or rolls back, which is what makes the capacity check
 * in bookings.service.ts race-safe instead of a check-then-act gap.
 */
export async function lockDepartureForBooking(
  departureId: string,
  transaction: Transaction
): Promise<{ departure: TourDeparture; remainingCapacity: number } | null> {
  const departure = await TourDeparture.findOne({
    where: { id: departureId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!departure) return null;

  const bookedCount = (await Booking.sum("participantCount", {
    where: { departureId, status: CAPACITY_HOLDING_STATUSES },
    transaction,
  })) as number | null;

  return { departure, remainingCapacity: departure.capacity - (bookedCount ?? 0) };
}
