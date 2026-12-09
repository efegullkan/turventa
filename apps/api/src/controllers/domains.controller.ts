import { Request, Response } from "express";
import { Agency } from "../models";
import { searchDomains } from "../services/domain-search.service";
import { getEffectiveLimits } from "../services/subscriptions.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

/** Looks up <name>.com / .org / .net. Without a `name` it searches for the
 * agency's own name, so the page can show answers the moment it opens. */
export async function search(req: Request, res: Response): Promise<void> {
  const acentaId = req.auth!.acentaId;

  // Custom domains are a plan feature. An agency with no subscription record
  // is unrestricted, as everywhere else.
  const limits = await getEffectiveLimits(acentaId);
  if (limits.subscriptionStatus !== null && !limits.customDomainEnabled) {
    throw new AppError("Özel alan adı mevcut planınızda yer almıyor. Kullanmak için planınızı yükseltin.", 403);
  }

  const typed = typeof req.query.name === "string" ? req.query.name.trim() : "";
  let name = typed;
  if (!name) {
    const agency = await Agency.findByPk(acentaId, { attributes: ["name", "slug"] });
    name = agency?.name ?? "";
  }

  const result = await searchDomains(name);
  sendSuccess(res, { ...result, usedAgencyName: !typed });
}
