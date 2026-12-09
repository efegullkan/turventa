import { WebsitePageMeta } from "../models";
import type { WebsitePageType } from "@turventa/shared";
import { AppError } from "../utils/app-error";
import { ensureWebsiteInitialized } from "./website-bootstrap.service";

const PAGE_TYPES: WebsitePageType[] = ["home", "tours", "about", "contact"];

export async function listPageMeta(acentaId: string): Promise<WebsitePageMeta[]> {
  await ensureWebsiteInitialized(acentaId);
  return WebsitePageMeta.findAll({ where: { acentaId } });
}

export async function updatePageMeta(acentaId: string, pageType: unknown, input: unknown): Promise<WebsitePageMeta> {
  if (typeof pageType !== "string" || !PAGE_TYPES.includes(pageType as WebsitePageType)) {
    throw new AppError("Geçersiz sayfa türü.", 422);
  }
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const seoTitle = typeof raw.seoTitle === "string" ? raw.seoTitle.trim().slice(0, 70) || null : null;
  const seoDescription =
    typeof raw.seoDescription === "string" ? raw.seoDescription.trim().slice(0, 200) || null : null;

  const [meta] = await WebsitePageMeta.findOrCreate({
    where: { acentaId, pageType: pageType as WebsitePageType },
    defaults: { acentaId, pageType: pageType as WebsitePageType },
  });

  meta.seoTitle = seoTitle;
  meta.seoDescription = seoDescription;
  await meta.save();
  return meta;
}
