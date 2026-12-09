import { Request, Response } from "express";
import * as tourCategoriesService from "../services/tour-categories.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import type { TourCategoryWithCount } from "../services/tour-categories.service";

function serializeCategory(category: TourCategoryWithCount) {
  return {
    id: category.id,
    name: category.name,
    tourCount: category.tourCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const categories = await tourCategoriesService.listCategories(req.auth!.acentaId);
  sendSuccess(res, categories.map(serializeCategory));
}

export async function create(req: Request, res: Response): Promise<void> {
  const name = (req.body ?? {}).name;
  if (typeof name !== "string") {
    throw new AppError("Kategori adı zorunludur.", 422);
  }
  const category = await tourCategoriesService.createCategory(req.auth!.acentaId, name);
  sendSuccess(res, serializeCategory({ ...category.toJSON(), tourCount: 0 } as TourCategoryWithCount), 201);
}

export async function rename(req: Request, res: Response): Promise<void> {
  const name = (req.body ?? {}).name;
  if (typeof name !== "string") {
    throw new AppError("Kategori adı zorunludur.", 422);
  }
  await tourCategoriesService.renameCategory(req.auth!.acentaId, req.params.id, name);
  const categories = await tourCategoriesService.listCategories(req.auth!.acentaId);
  const updated = categories.find((c) => c.id === req.params.id);
  sendSuccess(res, updated ? serializeCategory(updated) : null);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const reassignToCategoryId = (req.body ?? {}).reassignToCategoryId;
  await tourCategoriesService.deleteCategory(
    req.auth!.acentaId,
    req.params.id,
    typeof reassignToCategoryId === "string" && reassignToCategoryId ? reassignToCategoryId : null
  );
  sendSuccess(res, { id: req.params.id });
}
