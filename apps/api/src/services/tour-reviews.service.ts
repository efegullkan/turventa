import { fn, col, Op } from "sequelize";
import type {
  AgencyTourReviewDTO,
  PublicTourReviewDTO,
  TourRatingSummaryDTO,
  TourReviewsPageDTO,
} from "@turventa/shared";
import { Booking, Customer, Tour, TourReview } from "../models";
import type { TourReviewStatus } from "../models/tour-review.model";
import { AppError } from "../utils/app-error";
import { createNotification } from "./notifications.service";
import { assertFeatureEnabled } from "./subscriptions.service";

export const MAX_TITLE_LENGTH = 120;
export const MAX_COMMENT_LENGTH = 2000;
export const MAX_REPLY_LENGTH = 1000;
const PUBLIC_PAGE_SIZE = 10;

const EMPTY_DISTRIBUTION = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as const;

function roundAverage(value: number): number {
  return Math.round(value * 10) / 10;
}

/** "Ayşe Yılmaz" → "Ayşe Y." — enough to look human, not enough to identify. */
export function displayName(customer: Pick<Customer, "firstName" | "lastName"> | null | undefined): string {
  if (!customer) return "Müşteri";
  const first = customer.firstName.trim();
  const initial = customer.lastName.trim().charAt(0);
  return initial ? `${first} ${initial.toLocaleUpperCase("tr")}.` : first || "Müşteri";
}

/** Average and count of the published reviews of several tours at once. */
export async function getRatingSummaries(
  acentaId: string,
  tourIds: string[]
): Promise<Map<string, { average: number; count: number }>> {
  const result = new Map<string, { average: number; count: number }>();
  if (tourIds.length === 0) return result;
  const rows = (await TourReview.findAll({
    attributes: ["tourId", [fn("AVG", col("rating")), "average"], [fn("COUNT", col("id")), "count"]],
    where: { acentaId, tourId: { [Op.in]: tourIds }, status: "published" },
    group: ["tourId"],
    raw: true,
  })) as unknown as Array<{ tourId: string; average: string; count: string }>;
  for (const row of rows) {
    result.set(row.tourId, { average: roundAverage(Number(row.average)), count: Number(row.count) });
  }
  return result;
}

export async function getTourRatingSummary(acentaId: string, tourId: string): Promise<TourRatingSummaryDTO> {
  const rows = (await TourReview.findAll({
    attributes: ["rating", [fn("COUNT", col("id")), "count"]],
    where: { acentaId, tourId, status: "published" },
    group: ["rating"],
    raw: true,
  })) as unknown as Array<{ rating: number; count: string }>;

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { ...EMPTY_DISTRIBUTION };
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    const stars = Number(row.rating) as 1 | 2 | 3 | 4 | 5;
    const count = Number(row.count);
    distribution[stars] = count;
    total += count;
    sum += stars * count;
  }
  return { average: total > 0 ? roundAverage(sum / total) : null, count: total, distribution };
}

function toPublicDto(review: TourReview & { customer?: Customer | null }): PublicTourReviewDTO {
  return {
    id: review.id,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    authorName: displayName(review.customer),
    verifiedBooking: review.verifiedBooking,
    agencyReply: review.agencyReply,
    agencyRepliedAt: review.agencyRepliedAt ? review.agencyRepliedAt.toISOString() : null,
    createdAt: review.createdAt.toISOString(),
  };
}

export async function listPublicReviews(acentaId: string, tourId: string, page: number): Promise<TourReviewsPageDTO> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const [summary, { rows, count }] = await Promise.all([
    getTourRatingSummary(acentaId, tourId),
    TourReview.findAndCountAll({
      where: { acentaId, tourId, status: "published" },
      include: [{ model: Customer, as: "customer", attributes: ["firstName", "lastName"] }],
      order: [["createdAt", "DESC"]],
      limit: PUBLIC_PAGE_SIZE,
      offset: (safePage - 1) * PUBLIC_PAGE_SIZE,
    }),
  ]);
  return {
    summary,
    items: rows.map((row) => toPublicDto(row as TourReview & { customer?: Customer | null })),
    page: safePage,
    pageSize: PUBLIC_PAGE_SIZE,
    total: count,
  };
}

/** The signed-in customer's own review of a tour (published or hidden), if any. */
export async function getOwnReview(acentaId: string, tourId: string, customerId: string) {
  const review = await TourReview.findOne({ where: { acentaId, tourId, customerId } });
  if (!review) return null;
  return { ...toPublicDto(review), authorName: "", status: review.status };
}

export interface ReviewInput {
  rating: unknown;
  title?: unknown;
  comment?: unknown;
}

function cleanText(value: unknown, max: number, label: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new AppError(`${label} geçersiz.`, 422);
  // eslint-disable-next-line no-control-regex -- stripping control characters is the point
  const text = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  if (text.length > max) throw new AppError(`${label} en fazla ${max} karakter olabilir.`, 422);
  return text === "" ? null : text;
}

/**
 * Creates the customer's review of a tour, or updates it if they already
 * wrote one (one review per customer per tour). A review the agency hid stays
 * hidden when edited — editing is not a way around moderation.
 */
export async function saveReview(
  acentaId: string,
  tourId: string,
  customerId: string,
  input: ReviewInput
): Promise<{ review: TourReview; created: boolean }> {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError("Lütfen 1 ile 5 arasında bir puan verin.", 422);
  }
  const title = cleanText(input.title, MAX_TITLE_LENGTH, "Başlık");
  const comment = cleanText(input.comment, MAX_COMMENT_LENGTH, "Yorum");

  const tour = await Tour.findOne({ where: { id: tourId, acentaId, status: "published" }, attributes: ["id", "name"] });
  if (!tour) throw new AppError("Tur bulunamadı.", 404);

  const hasBooking =
    (await Booking.count({ where: { acentaId, tourId, customerId, status: { [Op.in]: ["confirmed", "completed"] } } })) > 0;

  const existing = await TourReview.findOne({ where: { tourId, customerId } });
  if (existing) {
    existing.rating = rating;
    existing.title = title;
    existing.comment = comment;
    existing.verifiedBooking = existing.verifiedBooking || hasBooking;
    await existing.save();
    return { review: existing, created: false };
  }

  const review = await TourReview.create({ acentaId, tourId, customerId, rating, title, comment, verifiedBooking: hasBooking });

  try {
    await createNotification(acentaId, {
      type: "new_review",
      title: "Yeni tur değerlendirmesi",
      message: `${tour.name} için ${rating} yıldızlı yeni bir değerlendirme geldi.`,
      link: "/dashboard/reviews",
    });
  } catch {
    // A missed notification must never undo a review that was saved.
  }
  return { review, created: true };
}

// --- agency dashboard ---------------------------------------------------------

export interface AgencyReviewFilters {
  status?: TourReviewStatus;
  tourId?: string;
  rating?: number;
  page: number;
  pageSize: number;
}

export async function listAgencyReviews(acentaId: string, filters: AgencyReviewFilters) {
  const where: Record<string, unknown> = { acentaId };
  if (filters.status) where.status = filters.status;
  if (filters.tourId) where.tourId = filters.tourId;
  if (filters.rating) where.rating = filters.rating;

  const [{ rows, count }, statsRows] = await Promise.all([
    TourReview.findAndCountAll({
      where,
      include: [
        { model: Tour, as: "tour", attributes: ["id", "name", "slug"] },
        { model: Customer, as: "customer", attributes: ["firstName", "lastName", "email"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: filters.pageSize,
      offset: (filters.page - 1) * filters.pageSize,
    }),
    TourReview.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"], [fn("AVG", col("rating")), "average"]],
      where: { acentaId },
      group: ["status"],
      raw: true,
    }) as unknown as Promise<Array<{ status: TourReviewStatus; count: string; average: string }>>,
  ]);

  const stat = (status: TourReviewStatus) => statsRows.find((row) => row.status === status);
  const published = Number(stat("published")?.count ?? 0);
  const hidden = Number(stat("hidden")?.count ?? 0);

  const items: AgencyTourReviewDTO[] = rows.map((row) => {
    const review = row as TourReview & {
      tour?: Pick<Tour, "id" | "name" | "slug"> | null;
      customer?: Pick<Customer, "firstName" | "lastName" | "email"> | null;
    };
    return {
      id: review.id,
      tourId: review.tourId,
      tourName: review.tour?.name ?? "—",
      tourSlug: review.tour?.slug ?? "",
      customerName: review.customer ? `${review.customer.firstName} ${review.customer.lastName}`.trim() : "—",
      customerEmail: review.customer?.email ?? null,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      status: review.status,
      verifiedBooking: review.verifiedBooking,
      agencyReply: review.agencyReply,
      agencyRepliedAt: review.agencyRepliedAt ? review.agencyRepliedAt.toISOString() : null,
      createdAt: review.createdAt.toISOString(),
    };
  });

  return {
    items,
    total: count,
    page: filters.page,
    pageSize: filters.pageSize,
    stats: {
      published,
      hidden,
      average: published > 0 ? roundAverage(Number(stat("published")?.average ?? 0)) : null,
    },
  };
}

export interface ReviewModeration {
  status?: unknown;
  reply?: unknown;
}

/** Hide or re-show a review, and/or write or remove the agency's public reply. */
export async function moderateReview(acentaId: string, reviewId: string, input: ReviewModeration): Promise<void> {
  const review = await TourReview.findOne({ where: { id: reviewId, acentaId } });
  if (!review) throw new AppError("Değerlendirme bulunamadı.", 404);

  if (input.status !== undefined) {
    if (input.status !== "published" && input.status !== "hidden") {
      throw new AppError("Geçersiz durum.", 422);
    }
    review.status = input.status;
  }
  if (input.reply !== undefined) {
    const reply = cleanText(input.reply, MAX_REPLY_LENGTH, "Yanıt");
    // Taking an existing reply down is always allowed; writing one is a plan feature.
    if (reply) {
      await assertFeatureEnabled(
        acentaId,
        "reviewReplies",
        "Değerlendirmelere yanıt vermek mevcut paketinizde yer almıyor. Yanıt yazmak için paketinizi yükseltin."
      );
    }
    review.agencyReply = reply;
    review.agencyRepliedAt = reply ? new Date() : null;
  }
  await review.save();
}
