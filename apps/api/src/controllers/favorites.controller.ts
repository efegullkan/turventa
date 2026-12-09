import { Request, Response } from "express";
import * as favoritesService from "../services/favorites.service";
import { sendSuccess } from "../utils/api-response";
import { serializeTour } from "../utils/serializers";
import { AppError } from "../utils/app-error";

export async function list(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const tours = await favoritesService.listFavoriteTours(acentaId, sub);
  sendSuccess(res, tours.map(serializeTour));
}

export async function add(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const { tourId } = req.params;
  if (!tourId) {
    throw new AppError("Tur belirtilmedi.", 422);
  }
  await favoritesService.addFavoriteTour(acentaId, sub, tourId);
  sendSuccess(res, { favorited: true }, 201);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { acentaId, sub } = req.customerAuth!;
  const { tourId } = req.params;
  await favoritesService.removeFavoriteTour(acentaId, sub, tourId);
  sendSuccess(res, { favorited: false });
}
