import { FavoriteTour, Tour } from "../models";
import { AppError } from "../utils/app-error";

/** Every query here is scoped by both acentaId and customerId — a customer
 * can never see or touch another customer's favorites, and a favorite row
 * can never resolve under the wrong agency even if the tour id were guessed. */

export async function listFavoriteTours(acentaId: string, customerId: string): Promise<Tour[]> {
  const favorites = await FavoriteTour.findAll({
    where: { acentaId, customerId },
    include: [{ model: Tour, as: "tour" }],
    order: [["createdAt", "DESC"]],
  });
  return favorites
    .map((favorite) => (favorite as FavoriteTour & { tour: Tour | null }).tour)
    .filter((tour): tour is Tour => tour !== null);
}

export async function addFavoriteTour(acentaId: string, customerId: string, tourId: string): Promise<void> {
  const tour = await Tour.findOne({ where: { id: tourId, acentaId } });
  if (!tour) {
    throw new AppError("Tur bulunamadı.", 404);
  }

  await FavoriteTour.findOrCreate({
    where: { acentaId, customerId, tourId },
    defaults: { acentaId, customerId, tourId },
  });
}

export async function removeFavoriteTour(acentaId: string, customerId: string, tourId: string): Promise<void> {
  await FavoriteTour.destroy({ where: { acentaId, customerId, tourId } });
}
