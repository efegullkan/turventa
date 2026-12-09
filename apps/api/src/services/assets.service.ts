import type { Transaction } from "sequelize";
import { Asset, WebsiteSection, WebsiteSettings } from "../models";
import { AppError } from "../utils/app-error";
import { DEFAULT_THEME } from "../utils/website-theme";
import { deleteStoredFile } from "./storage.service";

export async function recordAsset(acentaId: string, url: string, fileName: string, sizeBytes: number, transaction?: Transaction): Promise<Asset> {
  return Asset.create({ acentaId, url, fileName, sizeBytes }, { transaction });
}

export async function listAssets(acentaId: string): Promise<Array<Asset & { usageCount: number }>> {
  const [assets, settings, sections] = await Promise.all([
    Asset.findAll({ where: { acentaId }, order: [["createdAt", "DESC"]] }),
    WebsiteSettings.findOne({ where: { acentaId } }),
    WebsiteSection.findAll({ where: { acentaId, pageType: "home" } }),
  ]);

  const haystack = JSON.stringify({
    theme: settings?.draftTheme ?? DEFAULT_THEME,
    sections: sections.map((s) => s.config),
  });

  return assets.map((asset) =>
    Object.assign(asset, { usageCount: countOccurrences(haystack, asset.url) })
  );
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  return haystack.split(needle).length - 1;
}

export async function updateAssetAltText(acentaId: string, assetId: string, altText: string | null): Promise<Asset> {
  const asset = await Asset.findOne({ where: { id: assetId, acentaId } });
  if (!asset) throw new AppError("Görsel bulunamadı.", 404);
  asset.altText = altText ? altText.trim().slice(0, 300) : null;
  await asset.save();
  return asset;
}

export async function deleteAsset(acentaId: string, assetId: string): Promise<void> {
  const asset = await Asset.findOne({ where: { id: assetId, acentaId } });
  if (!asset) throw new AppError("Görsel bulunamadı.", 404);

  const [settings, sections] = await Promise.all([
    WebsiteSettings.findOne({ where: { acentaId } }),
    WebsiteSection.findAll({ where: { acentaId, pageType: "home" } }),
  ]);
  const haystack = JSON.stringify({
    theme: settings?.draftTheme ?? DEFAULT_THEME,
    sections: sections.map((s) => s.config),
  });

  if (countOccurrences(haystack, asset.url) > 0) {
    throw new AppError("Bu görsel şu anda sitenizde kullanılıyor, önce ilgili alandan kaldırın.", 409);
  }

  await asset.destroy();
  // The row is what counts against the agency's storage; the file goes with it.
  await deleteStoredFile(asset.url);
}
