import { Request, Response } from "express";
import * as billingService from "../services/billing.service";
import * as offersService from "../services/offers.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

export async function overview(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await billingService.getBillingOverview(req.auth!.acentaId));
}

export async function changePlan(req: Request, res: Response): Promise<void> {
  const packageId = req.body?.packageId;
  if (typeof packageId !== "string" || !packageId) {
    throw new AppError("Bir plan seçiniz.", 422);
  }
  await billingService.changeOwnPlan(req.auth!.acentaId, packageId);
  sendSuccess(res, await billingService.getBillingOverview(req.auth!.acentaId));
}

export async function applyOffer(req: Request, res: Response): Promise<void> {
  const code = req.body?.code;
  if (typeof code !== "string" || !code.trim()) {
    throw new AppError("Teklif kodunu giriniz.", 422);
  }
  await offersService.redeemCode(req.auth!.acentaId, code);
  sendSuccess(res, await billingService.getBillingOverview(req.auth!.acentaId));
}

export async function deleteAccount(req: Request, res: Response): Promise<void> {
  const { password, confirmName } = req.body ?? {};
  if (typeof password !== "string" || !password || typeof confirmName !== "string" || !confirmName) {
    throw new AppError("Şifrenizi ve acente adını giriniz.", 422);
  }
  await billingService.deleteAgencyAccount(req.auth!.acentaId, req.auth!.sub, { password, confirmName });
  sendSuccess(res, { message: "Hesabınız ve tüm verileriniz silindi." });
}
