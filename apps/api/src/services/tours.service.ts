import { sequelize } from "../config/database";
import { Agency, Booking, Tour, TourCategory } from "../models";
import type { TourCreationAttributes, TourStatus } from "../models/tour.model";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { findPublicBySlug } from "./agencies.service";
import { getEffectiveLimits } from "./subscriptions.service";

interface CreateTourInput {
  name: string;
  shortDescription: string;
  description: string;
  location: string;
  categoryId: string;
  pricePerPerson: number;
  currency: string;
  durationDays: number;
  durationNights: number;
  capacity: number;
  startDate: string;
  endDate: string;
  status: TourStatus;
  coverImageUrl: string | null;
  galleryImages: string[];
  included: string | null;
  excluded: string | null;
  itinerary: string | null;
  importantInfo: string | null;
}

async function generateUniqueSlug(name: string): Promise<string> {
  const baseSlug = slugify(name) || "tur";
  let slug = baseSlug;
  let suffix = 1;

  while (await Tour.findOne({ where: { slug } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

const CATEGORY_INCLUDE = [{ model: TourCategory, as: "category" as const }];

export async function listTours(acentaId: string): Promise<Tour[]> {
  return Tour.findAll({ where: { acentaId }, include: CATEGORY_INCLUDE, order: [["createdAt", "DESC"]] });
}

export async function findOwnedById(acentaId: string, tourId: string): Promise<Tour | null> {
  return Tour.findOne({ where: { id: tourId, acentaId }, include: CATEGORY_INCLUDE });
}

async function assertCategoryOwnedByAgency(acentaId: string, categoryId: string): Promise<void> {
  const category = await TourCategory.findOne({ where: { id: categoryId, acentaId } });
  if (!category) {
    throw new AppError("Seçilen kategori bulunamadı.", 422);
  }
}

/**
 * Locks the agency row for the duration of the transaction so two
 * concurrent tour-creation requests can't both pass the count check and
 * push the agency over its package's tour limit.
 */
export async function createTour(acentaId: string, input: CreateTourInput): Promise<Tour> {
  const slug = await generateUniqueSlug(input.name);
  await assertCategoryOwnedByAgency(acentaId, input.categoryId);

  const tour = await sequelize.transaction(async (transaction) => {
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });

    const { maxTours } = await getEffectiveLimits(acentaId);
    if (maxTours !== null) {
      const currentCount = await Tour.count({ where: { acentaId }, transaction });
      if (currentCount >= maxTours) {
        throw new AppError(
          `Paket limitine ulaşıldı: en fazla ${maxTours} tur oluşturabilirsiniz. Daha fazla tur için paketinizi yükseltin.`,
          403
        );
      }
    }

    const attributes: TourCreationAttributes = {
      acentaId,
      slug,
      ...input,
      galleryImages: input.galleryImages.length > 0 ? input.galleryImages : null,
    };

    return Tour.create(attributes, { transaction });
  });

  await tour.reload({ include: CATEGORY_INCLUDE });
  return tour;
}

export async function updateTour(
  acentaId: string,
  tourId: string,
  input: CreateTourInput
): Promise<Tour | null> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return null;

  await assertCategoryOwnedByAgency(acentaId, input.categoryId);

  if (input.name !== tour.name) {
    tour.slug = await generateUniqueSlug(input.name);
  }

  tour.name = input.name;
  tour.shortDescription = input.shortDescription;
  tour.description = input.description;
  tour.location = input.location;
  tour.categoryId = input.categoryId;
  tour.pricePerPerson = input.pricePerPerson;
  tour.currency = input.currency;
  tour.durationDays = input.durationDays;
  tour.durationNights = input.durationNights;
  tour.capacity = input.capacity;
  tour.startDate = input.startDate;
  tour.endDate = input.endDate;
  tour.status = input.status;
  tour.coverImageUrl = input.coverImageUrl;
  tour.galleryImages = input.galleryImages.length > 0 ? input.galleryImages : null;
  tour.included = input.included;
  tour.excluded = input.excluded;
  tour.itinerary = input.itinerary;
  tour.importantInfo = input.importantInfo;

  await tour.save();
  await tour.reload({ include: CATEGORY_INCLUDE });
  return tour;
}

export async function deleteTour(acentaId: string, tourId: string): Promise<boolean> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) return false;

  // The FK is ON DELETE CASCADE at the DB level — without this guard,
  // deleting a tour would silently wipe out every booking (and their
  // status/payment history) ever made against it.
  const bookingCount = await Booking.count({ where: { tourId, acentaId } });
  if (bookingCount > 0) {
    throw new AppError(
      `Bu tur silinemez: ${bookingCount} rezervasyon kaydı var. Önce turu pasife alabilirsiniz.`,
      409
    );
  }

  await tour.destroy();
  return true;
}

/**
 * Resolves which agency's storefront a bare tour slug belongs to, without
 * exposing full tour data. Used only to 307-redirect the legacy top-level
 * `/[tourSlug]` route to its canonical `/agency/[agencySlug]/turlar/[tourSlug]`
 * URL, so any old bookmark or shared link still lands on a real, branded page.
 */
export async function findAgencySlugForPublishedTourSlug(tourSlug: string): Promise<string | null> {
  const tour = await Tour.findOne({
    where: { slug: tourSlug, status: "published" },
    include: [{ model: Agency, as: "agency", attributes: ["slug"], where: { status: "active" } }],
  });
  return (tour as (Tour & { agency?: Agency | null }) | null)?.agency?.slug ?? null;
}

/**
 * Public agency storefront: lists published tours belonging to the agency
 * resolved from `agencySlug`. Every query is scoped by the agency's own id,
 * so one agency's tours can never leak onto another agency's site.
 */
export async function listPublishedByAgencySlug(agencySlug: string): Promise<Tour[] | null> {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) return null;

  return Tour.findAll({
    where: { acentaId: agency.id, status: "published" },
    include: CATEGORY_INCLUDE,
    order: [["createdAt", "DESC"]],
  });
}

/**
 * Public agency storefront: resolves a single published tour, requiring
 * both the agency slug and the tour slug to match the SAME agency. This is
 * the tenant-isolation check — a tour never resolves under another
 * agency's storefront URL even though tour slugs are globally unique.
 */
export async function findPublishedByAgencyAndTourSlug(
  agencySlug: string,
  tourSlug: string
): Promise<{ agency: Agency; tour: Tour } | null> {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) return null;

  const tour = await Tour.findOne({
    where: { slug: tourSlug, acentaId: agency.id, status: "published" },
    include: CATEGORY_INCLUDE,
  });
  if (!tour) return null;

  return { agency, tour };
}
