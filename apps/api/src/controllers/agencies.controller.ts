import { Request, Response } from "express";
import * as agenciesService from "../services/agencies.service";
import { sendSuccess } from "../utils/api-response";
import { serializeAgency } from "../utils/serializers";
import { AppError } from "../utils/app-error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_PATTERN = /^https?:\/\/.+/i;
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

function validateProfileBody(body: Record<string, unknown>): void {
  if (body.name !== undefined && !String(body.name).trim()) {
    throw new AppError("Acente adı boş olamaz.", 422);
  }
  if (body.email && !EMAIL_PATTERN.test(String(body.email))) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }
  for (const field of ["instagramUrl", "facebookUrl", "websiteUrl", "logoUrl"] as const) {
    if (body[field] && !URL_PATTERN.test(String(body[field]))) {
      throw new AppError("Bağlantılar http:// veya https:// ile başlamalıdır.", 422);
    }
  }
  for (const field of ["primaryColor", "secondaryColor"] as const) {
    if (body[field] && !HEX_COLOR_PATTERN.test(String(body[field]))) {
      throw new AppError("Renkler #RRGGBB formatında olmalıdır.", 422);
    }
  }
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  validateProfileBody(body);

  const agency = await agenciesService.updateAgencyProfile(req.auth!.acentaId, body);
  sendSuccess(res, { agency: serializeAgency(agency) });
}

export async function getPublicSiteStatus(req: Request, res: Response): Promise<void> {
  const { state, agency } = await agenciesService.getPublicSiteStatus(req.params.slug);
  sendSuccess(res, { state, agency: agency ? serializeAgency(agency) : null });
}

export async function getPublicBySlug(req: Request, res: Response): Promise<void> {
  const agency = await agenciesService.findPublicBySlug(req.params.slug);
  if (!agency) {
    throw new AppError("Acente bulunamadı.", 404);
  }
  sendSuccess(res, serializeAgency(agency));
}
