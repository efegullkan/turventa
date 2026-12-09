import { Request, Response } from "express";
import { findPublicBySlug } from "../services/agencies.service";
import { getEffectiveLimits } from "../services/subscriptions.service";
import { getPublicSnapshot } from "../services/website-settings.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

/** Unauthenticated: the agency storefront's design/content configuration.
 * Resolves through findPublicBySlug, so a suspended agency's website
 * config is just as unreachable as the rest of its public site. */
export async function getPublicWebsiteConfig(req: Request, res: Response): Promise<void> {
  const agency = await findPublicBySlug(req.params.agencySlug);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }

  const [snapshot, limits] = await Promise.all([getPublicSnapshot(agency.id), getEffectiveLimits(agency.id)]);
  // The "made with Turventa" line is on for everyone unless the plan buys it off.
  sendSuccess(res, { ...snapshot, branding: { showTurventaCredit: limits.features.removeBranding !== true } });
}
