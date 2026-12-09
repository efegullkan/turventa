import { Request, Response } from "express";
import * as offersService from "../services/offers.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

export async function preview(req: Request, res: Response): Promise<void> {
  const code = req.query.code;
  if (typeof code !== "string" || !code.trim()) {
    throw new AppError("Teklif kodunu giriniz.", 422);
  }
  sendSuccess(res, await offersService.previewOffer(code, null));
}
