import { Request, Response } from "express";
import { listAgencyReviews, moderateReview } from "../services/tour-reviews.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function list(req: Request, res: Response): Promise<void> {
  const status = req.query.status === "published" || req.query.status === "hidden" ? req.query.status : undefined;
  const tourId = typeof req.query.tourId === "string" && UUID.test(req.query.tourId) ? req.query.tourId : undefined;
  const rating = Number(req.query.rating);
  sendSuccess(
    res,
    await listAgencyReviews(req.auth!.acentaId, {
      status,
      tourId,
      rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
      page: Math.max(1, Number(req.query.page) || 1),
      pageSize: Math.min(50, Math.max(1, Number(req.query.pageSize) || 20)),
    })
  );
}

export async function moderate(req: Request, res: Response): Promise<void> {
  if (!UUID.test(req.params.id)) throw new AppError("Değerlendirme bulunamadı.", 404);
  const body = (req.body ?? {}) as Record<string, unknown>;
  await moderateReview(req.auth!.acentaId, req.params.id, { status: body.status, reply: body.reply });
  sendSuccess(res, { message: "Değerlendirme güncellendi." });
}
