import { Request, Response } from "express";
import * as toursService from "../services/tours.service";
import { getRatingSummaries } from "../services/tour-reviews.service";
import { sendSuccess } from "../utils/api-response";
import { serializeTour } from "../utils/serializers";
import { AppError } from "../utils/app-error";
import type { TourStatus } from "../models/tour.model";

const REQUIRED_FIELDS = [
  "name",
  "shortDescription",
  "description",
  "location",
  "categoryId",
  "pricePerPerson",
  "durationDays",
  "capacity",
  "startDate",
  "endDate",
] as const;

interface ParsedTourInput {
  name: string;
  shortDescription: string;
  description: string;
  location: string;
  categoryId: string;
  pricePerPerson: number;
  currency: string;
  durationDays: number;
  durationNights: number;
  capacity: number;
  startDate: string;
  endDate: string;
  status: TourStatus;
  coverImageUrl: string | null;
  galleryImages: string[];
  included: string | null;
  excluded: string | null;
  itinerary: string | null;
  importantInfo: string | null;
}

function parseGalleryImages(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

function optionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseStatus(value: unknown): TourStatus {
  if (value === "published" || value === "inactive") return value;
  return "draft";
}

function parseTourInput(body: Record<string, unknown>): ParsedTourInput {
  for (const field of REQUIRED_FIELDS) {
    if (!body[field]) {
      throw new AppError("Tüm zorunlu alanları doldurunuz.", 422);
    }
  }

  const pricePerPerson = Number(body.pricePerPerson);
  const durationDays = Number(body.durationDays);
  const durationNights = Number(body.durationNights);
  const capacity = Number(body.capacity);

  if (!Number.isFinite(pricePerPerson) || pricePerPerson < 0) {
    throw new AppError("Geçerli bir fiyat giriniz.", 422);
  }
  if (!Number.isInteger(durationDays) || durationDays < 1) {
    throw new AppError("Geçerli bir gün sayısı giriniz.", 422);
  }
  if (!Number.isInteger(durationNights) || durationNights < 0) {
    throw new AppError("Geçerli bir gece sayısı giriniz.", 422);
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new AppError("Geçerli bir kapasite giriniz.", 422);
  }

  return {
    name: String(body.name),
    shortDescription: String(body.shortDescription),
    description: String(body.description),
    location: String(body.location),
    categoryId: String(body.categoryId),
    pricePerPerson,
    currency: (body.currency as string) || "TRY",
    durationDays,
    durationNights,
    capacity,
    startDate: String(body.startDate),
    endDate: String(body.endDate),
    status: parseStatus(body.status),
    coverImageUrl: optionalText(body.coverImageUrl),
    galleryImages: parseGalleryImages(body.galleryImages),
    included: optionalText(body.included),
    excluded: optionalText(body.excluded),
    itinerary: optionalText(body.itinerary),
    importantInfo: optionalText(body.importantInfo),
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const tours = await toursService.listTours(req.auth!.acentaId);
  sendSuccess(res, tours.map(serializeTour));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const tour = await toursService.findOwnedById(req.auth!.acentaId, req.params.id);
  if (!tour) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, serializeTour(tour));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseTourInput(req.body ?? {});
  const tour = await toursService.createTour(req.auth!.acentaId, input);
  sendSuccess(res, serializeTour(tour), 201);
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseTourInput(req.body ?? {});
  const tour = await toursService.updateTour(req.auth!.acentaId, req.params.id, input);
  if (!tour) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, serializeTour(tour));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const deleted = await toursService.deleteTour(req.auth!.acentaId, req.params.id);
  if (!deleted) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, { id: req.params.id });
}

/**
 * Resolves the owning agency's slug for a bare tour slug — used solely to
 * 307-redirect the legacy `/[tourSlug]` route to its canonical agency-scoped
 * URL. Returns only the agency slug, never full tour data.
 */
export async function resolveAgencyForSlug(req: Request, res: Response): Promise<void> {
  const agencySlug = await toursService.findAgencySlugForPublishedTourSlug(req.params.slug);
  if (!agencySlug) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  sendSuccess(res, { agencySlug });
}

export async function listPublicByAgency(req: Request, res: Response): Promise<void> {
  const tours = await toursService.listPublishedByAgencySlug(req.params.agencySlug);
  if (tours === null) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  const ratings = tours.length > 0 ? await getRatingSummaries(tours[0].acentaId, tours.map((tour) => tour.id)) : new Map();
  sendSuccess(
    res,
    tours.map((tour) => {
      const rating = ratings.get(tour.id);
      return { ...serializeTour(tour), ratingAverage: rating?.average ?? null, ratingCount: rating?.count ?? 0 };
    })
  );
}

export async function getPublicByAgencyAndSlug(req: Request, res: Response): Promise<void> {
  const result = await toursService.findPublishedByAgencyAndTourSlug(
    req.params.agencySlug,
    req.params.tourSlug
  );
  if (!result) {
    throw new AppError("Tur bulunamadı.", 404);
  }
  const rating = (await getRatingSummaries(result.tour.acentaId, [result.tour.id])).get(result.tour.id);
  sendSuccess(res, { ...serializeTour(result.tour), ratingAverage: rating?.average ?? null, ratingCount: rating?.count ?? 0 });
}
