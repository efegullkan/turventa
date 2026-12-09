import { Request, Response } from "express";
import * as onboardingService from "../services/onboarding.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

export async function getStatus(req: Request, res: Response): Promise<void> {
  const status = await onboardingService.getStatus(req.auth!.acentaId);
  sendSuccess(res, status);
}

export async function saveBusinessInfo(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const status = await onboardingService.saveBusinessInfo(req.auth!.acentaId, {
    name: String(body.name ?? ""),
    description: String(body.description ?? ""),
    phone: String(body.phone ?? ""),
    email: String(body.email ?? ""),
    city: String(body.city ?? ""),
    address: body.address ? String(body.address) : null,
  });
  sendSuccess(res, status);
}

export async function saveBranding(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const status = await onboardingService.saveBranding(req.auth!.acentaId, {
    logoUrl: body.logoUrl ? String(body.logoUrl) : null,
    primaryColor: String(body.primaryColor ?? ""),
    secondaryColor: String(body.secondaryColor ?? ""),
  });
  sendSuccess(res, status);
}

export async function checkSlug(req: Request, res: Response): Promise<void> {
  const slug = typeof req.query.slug === "string" ? req.query.slug : "";
  if (!slug) {
    throw new AppError("Kontrol edilecek bir adres belirtiniz.", 422);
  }
  const result = await onboardingService.checkSlugAvailability(req.auth!.acentaId, slug);
  sendSuccess(res, result);
}

export async function saveSlug(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const status = await onboardingService.saveSlug(req.auth!.acentaId, String(body.slug ?? ""));
  sendSuccess(res, status);
}

export async function completeTourStep(req: Request, res: Response): Promise<void> {
  const status = await onboardingService.completeTourStep(req.auth!.acentaId);
  sendSuccess(res, status);
}

export async function complete(req: Request, res: Response): Promise<void> {
  const status = await onboardingService.completeOnboarding(req.auth!.acentaId);
  sendSuccess(res, status);
}
