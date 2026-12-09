import { Op } from "sequelize";
import { sequelize } from "../config/database";
import { Tour, TourCategory } from "../models";
import { AppError } from "../utils/app-error";

// Mirrors the categories every tour-category list used to be hardcoded to
// (components/dashboard/tour-form.tsx and category-showcase.tsx on the
// public site) — seeded once per agency on first access so existing public
// pages that reference these names by convention keep working out of the
// box, while agencies remain free to rename or delete any of them.
const DEFAULT_CATEGORY_NAMES = ["Doğa & Macera", "Deniz & Tekne", "Trekking", "Şehir Turu", "Kültür & Tarih"];

export interface TourCategoryWithCount {
  id: string;
  name: string;
  tourCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Idempotent, lazy seed — called from every read/write entry point below,
 * same pattern as website-bootstrap.service.ts's ensureWebsiteInitialized.
 * Never touches an agency that already has at least one category. */
export async function ensureDefaultCategoriesSeeded(acentaId: string): Promise<void> {
  const existingCount = await TourCategory.count({ where: { acentaId } });
  if (existingCount > 0) return;

  await TourCategory.bulkCreate(DEFAULT_CATEGORY_NAMES.map((name) => ({ acentaId, name })));
}

export async function listCategories(acentaId: string): Promise<TourCategoryWithCount[]> {
  await ensureDefaultCategoriesSeeded(acentaId);

  const [categories, counts] = await Promise.all([
    TourCategory.findAll({ where: { acentaId }, order: [["name", "ASC"]] }),
    Tour.findAll({
      where: { acentaId },
      attributes: ["categoryId", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      group: ["categoryId"],
      raw: true,
    }) as unknown as Promise<{ categoryId: string; count: string }[]>,
  ]);

  const countByCategoryId = new Map(counts.map((row) => [row.categoryId, Number(row.count)]));

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    tourCount: countByCategoryId.get(category.id) ?? 0,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  }));
}

function validateName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new AppError("Kategori adı zorunludur.", 422);
  }
  if (trimmed.length > 100) {
    throw new AppError("Kategori adı en fazla 100 karakter olabilir.", 422);
  }
  return trimmed;
}

async function assertNameAvailable(acentaId: string, name: string, excludingId?: string): Promise<void> {
  const existing = await TourCategory.findOne({
    where: {
      acentaId,
      name: { [Op.iLike]: name },
      ...(excludingId ? { id: { [Op.ne]: excludingId } } : {}),
    },
  });
  if (existing) {
    throw new AppError("Bu isimde bir kategori zaten var.", 409);
  }
}

export async function createCategory(acentaId: string, name: string): Promise<TourCategory> {
  await ensureDefaultCategoriesSeeded(acentaId);
  const trimmed = validateName(name);
  await assertNameAvailable(acentaId, trimmed);
  return TourCategory.create({ acentaId, name: trimmed });
}

export async function renameCategory(acentaId: string, categoryId: string, name: string): Promise<TourCategory> {
  const category = await TourCategory.findOne({ where: { id: categoryId, acentaId } });
  if (!category) {
    throw new AppError("Kategori bulunamadı.", 404);
  }
  const trimmed = validateName(name);
  await assertNameAvailable(acentaId, trimmed, categoryId);

  category.name = trimmed;
  await category.save();
  return category;
}

/**
 * Deletes a category. An agency must always keep at least one category (so
 * the tour form never has an empty dropdown), and a category with tours
 * still assigned to it can only be deleted alongside a `reassignToCategoryId`
 * to move those tours to — both checks exist here as a server-side backstop,
 * but the dashboard UI is expected to resolve them before ever calling this
 * (it already knows each category's tourCount from listCategories).
 */
export async function deleteCategory(
  acentaId: string,
  categoryId: string,
  reassignToCategoryId: string | null
): Promise<void> {
  const category = await TourCategory.findOne({ where: { id: categoryId, acentaId } });
  if (!category) {
    throw new AppError("Kategori bulunamadı.", 404);
  }

  const totalCount = await TourCategory.count({ where: { acentaId } });
  if (totalCount <= 1) {
    throw new AppError("En az bir kategori kalmalıdır — son kalan kategori silinemez.", 422);
  }

  await sequelize.transaction(async (transaction) => {
    const linkedTourCount = await Tour.count({ where: { acentaId, categoryId }, transaction });

    if (linkedTourCount > 0) {
      if (!reassignToCategoryId || reassignToCategoryId === categoryId) {
        throw new AppError(
          `Bu kategoriye bağlı ${linkedTourCount} tur var. Silmeden önce bu turların taşınacağı kategoriyi seçmelisiniz.`,
          422
        );
      }
      const target = await TourCategory.findOne({
        where: { id: reassignToCategoryId, acentaId },
        transaction,
      });
      if (!target) {
        throw new AppError("Taşınacak kategori bulunamadı.", 404);
      }
      await Tour.update(
        { categoryId: reassignToCategoryId },
        { where: { acentaId, categoryId }, transaction }
      );
    }

    await category.destroy({ transaction });
  });
}
