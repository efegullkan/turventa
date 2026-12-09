import { Request, Response } from "express";
import * as analyticsService from "../services/analytics.service";
import type { ClientEventInput } from "../services/analytics.service";
import { findPublicBySlug } from "../services/agencies.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

/** Unauthenticated by design (it runs before any customer logs in), scoped
 * to the agency resolved from the URL slug, rate-limited (see
 * public.routes.ts), and allowlisted to a fixed event-type schema — see
 * analytics.service.ts for exactly what's accepted and discarded. */
export async function recordEvent(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  await analyticsService.recordClientEvent(agency.id, (req.body ?? {}) as ClientEventInput);
  sendSuccess(res, { ok: true }, 201);
}
