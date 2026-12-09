import { Request, Response } from "express";
import * as departuresService from "../services/tour-departures.service";
import { sendSuccess } from "../utils/api-response";
import { serializeTourDeparture } from "../utils/serializers";
import { AppError } from "../utils/app-error";
import type { TourDepartureStatus } from "../models/tour-departure.model";

interface ParsedDepartureInput {
  startDate: string;
  endDate: string;
  capacity: number;
  adultPrice: number;
  childPrice: number;
  status: TourDepartureStatus;
  meetingPoint: string | null;
}

const VALID_STATUSES: TourDepartureStatus[] = ["active", "inactive", "cancelled"];

function parseDepartureInput(body: Record<string, unknown>): ParsedDepartureInput {
  if (!body.startDate || !body.endDate) {
    throw new AppError("Başlangıç ve bitiş tarihi zorunludur.", 422);
  }

  const capacity = Number(body.capacity);
  const adultPrice = Number(body.adultPrice);
  const childPrice = Number(body.childPrice);

  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new AppError("Geçerli bir kontenjan giriniz.", 422);
  }
  if (!Number.isFinite(adultPrice) || adultPrice < 0) {
    throw new AppError("Geçerli bir yetişkin fiyatı giriniz.", 422);
  }
  if (!Number.isFinite(childPrice) || childPrice < 0) {
    throw new AppError("Geçerli bir çocuk fiyatı giriniz.", 422);
  }

  const meetingPoint =
    typeof body.meetingPoint === "string" && body.meetingPoint.trim()
      ? body.meetingPoint.trim().slice(0, 255)
      : null;

  return {
    startDate: String(body.startDate),
    endDate: String(body.endDate),
    capacity,
    adultPrice,
    childPrice,
    status: VALID_STATUSES.includes(body.status as TourDepartureStatus)
      ? (body.status as TourDepartureStatus)
      : "active",
    meetingPoint,
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const departures = await departuresService.listDeparturesForTour(req.auth!.acentaId, req.params.id);
  if (departures === null) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, departures.map(serializeTourDeparture));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseDepartureInput(req.body ?? {});
  const departure = await departuresService.createDeparture(req.auth!.acentaId, req.params.id, input);
  if (!departure) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  // A brand-new departure has no bookings yet, so availability is trivial —
  // no need for the aggregate query that listing/updating require.
  sendSuccess(
    res,
    serializeTourDeparture(Object.assign(departure, { bookedCount: 0, remainingCapacity: departure.capacity })),
    201
  );
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseDepartureInput(req.body ?? {});
  const departure = await departuresService.updateDeparture(
    req.auth!.acentaId,
    req.params.id,
    req.params.departureId,
    input
  );
  if (!departure) {
    throw new AppError("Kalkış tarihi bulunamadı.", 404);
  }
  sendSuccess(res, serializeTourDeparture(departure));
}

export async function listPublic(req: Request, res: Response): Promise<void> {
  const departures = await departuresService.listActivePublicDeparturesForTour(
    req.params.agencySlug,
    req.params.tourSlug
  );
  if (departures === null) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, departures.map(serializeTourDeparture));
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const departure = await departuresService.cancelDeparture(
    req.auth!.acentaId,
    req.params.id,
    req.params.departureId
  );
  if (!departure) {
    throw new AppError("Kalkış tarihi bulunamadı.", 404);
  }
  sendSuccess(res, serializeTourDeparture(departure));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const result = await departuresService.deleteDeparture(
    req.auth!.acentaId,
    req.params.id,
    req.params.departureId
  );
  if (result === "not_found") {
    throw new AppError("Kalkış tarihi bulunamadı.", 404);
  }
  if (result === "has_bookings") {
    throw new AppError(
      "Bu kalkış tarihine ait rezervasyonlar bulunduğu için silinemez. Bunun yerine iptal edebilirsiniz.",
      409
    );
  }
  sendSuccess(res, { deleted: true });
}

const DEPARTURE_BUCKETS = ["upcoming", "near_full", "full", "cancelled", "past"] as const;

export async function listAgencyWide(req: Request, res: Response): Promise<void> {
  const bucketParam = req.query.bucket;
  const bucket = DEPARTURE_BUCKETS.includes(bucketParam as (typeof DEPARTURE_BUCKETS)[number])
    ? (bucketParam as (typeof DEPARTURE_BUCKETS)[number])
    : undefined;

  const rows = await departuresService.listDeparturesForAgency(req.auth!.acentaId, bucket);
  sendSuccess(
    res,
    rows.map((row) => ({
      ...serializeTourDeparture(row),
      tourName: row.tourName,
      tourSlug: row.tourSlug,
      bucket: row.bucket,
    }))
  );
}
