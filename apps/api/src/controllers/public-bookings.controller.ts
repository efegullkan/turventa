import { Request, Response } from "express";
import * as bookingsService from "../services/bookings.service";
import { sendSuccess } from "../utils/api-response";
import { serializePublicBookingConfirmation, serializePublicBookingLookup } from "../utils/serializers";
import { AppError } from "../utils/app-error";

function optionalText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 1000 ? trimmed : null;
}

function optionalIdempotencyKey(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 100) : null;
}

function optionalShortString(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

/** Requires requireCustomerAuth to have run first — a booking can only ever
 * be created for the signed-in customer making the request, never for an
 * arbitrary id supplied in the body. */
export async function create(req: Request, res: Response): Promise<void> {
  const { agencySlug, tourSlug } = req.params;
  const body = (req.body ?? {}) as Record<string, unknown>;

  if (typeof body.departureId !== "string" || !body.departureId) {
    throw new AppError("Lütfen bir kalkış tarihi seçin.", 422);
  }

  const adultCount = Number(body.adultCount);
  const childCount = body.childCount === undefined || body.childCount === null ? 0 : Number(body.childCount);

  const booking = await bookingsService.createPublicBooking({
    agencySlug,
    tourSlug,
    departureId: body.departureId,
    customerId: req.customerAuth!.sub,
    adultCount,
    childCount,
    notes: optionalText(body.notes),
    idempotencyKey: optionalIdempotencyKey(body.idempotencyKey),
    discountCode: optionalShortString(body.discountCode, 40),
    sessionId: optionalShortString(body.sessionId, 100),
  });

  sendSuccess(res, serializePublicBookingConfirmation(booking), 201);
}

export async function lookup(req: Request, res: Response): Promise<void> {
  const { agencySlug, reference } = req.params;

  if (!reference || !/^[A-Z0-9-]{4,20}$/i.test(reference)) {
    throw new AppError("Rezervasyon bulunamadı.", 404);
  }

  const booking = await bookingsService.findPublicBookingByReference(agencySlug, reference);
  if (!booking) {
    throw new AppError("Rezervasyon bulunamadı.", 404);
  }

  sendSuccess(res, serializePublicBookingLookup(booking));
}
