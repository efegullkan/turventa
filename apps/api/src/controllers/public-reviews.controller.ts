import { Request, Response } from "express";
import { Tour } from "../models";
import { findPublicBySlug } from "../services/agencies.service";
import { getOwnReview, listPublicReviews, saveReview } from "../services/tour-reviews.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";

/** Resolves the agency and published tour named in the URL — both must be publicly reachable. */
async function resolveTour(agencySlug: string, tourSlug: string) {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);
  const tour = await Tour.findOne({ where: { slug: tourSlug, acentaId: agency.id, status: "published" }, attributes: ["id", "acentaId"] });
  if (!tour) throw new AppError("Tur bulunamadı.", 404);
  return { agency, tour };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { agency, tour } = await resolveTour(req.params.agencySlug, req.params.tourSlug);
  sendSuccess(res, await listPublicReviews(agency.id, tour.id, Number(req.query.page) || 1));
}

/** The signed-in customer's own review of this tour (so the form can show it for editing). */
export async function mine(req: Request, res: Response): Promise<void> {
  const { agency, tour } = await resolveTour(req.params.agencySlug, req.params.tourSlug);
  sendSuccess(res, await getOwnReview(agency.id, tour.id, req.customerAuth!.sub));
}

export async function save(req: Request, res: Response): Promise<void> {
  const { agency, tour } = await resolveTour(req.params.agencySlug, req.params.tourSlug);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const { review, created } = await saveReview(agency.id, tour.id, req.customerAuth!.sub, {
    rating: body.rating,
    title: body.title,
    comment: body.comment,
  });
  sendSuccess(res, { id: review.id, created, status: review.status }, created ? 201 : 200);
}
