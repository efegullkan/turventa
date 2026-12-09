import type { WebsiteSectionType } from "@turventa/shared";
import { WebsiteNavItem, WebsitePageMeta, WebsiteSection } from "../models";
import type { WebsitePageType } from "@turventa/shared";
import { defaultSectionConfig } from "./website-sections";

/** Pure seed-data writers with no dependency on any other website-*.service
 * file — kept separate specifically so website-bootstrap.service.ts (which
 * every other website service calls into) can depend on these without
 * creating an import cycle back into those services. */

export const DEFAULT_SEED_ORDER: WebsiteSectionType[] = [
  "hero",
  "featured_tours",
  "destinations",
  "categories",
  "why_us",
  "about",
  "faq",
  "promo",
];

export const SYSTEM_NAV_SEED: Array<{ label: string; target: string }> = [
  { label: "Turlar", target: "/turlar" },
  { label: "Blog", target: "/blog" },
  { label: "Hakkımızda", target: "/hakkimizda" },
  { label: "İletişim", target: "/iletisim" },
];

const PAGE_TYPES: WebsitePageType[] = ["home", "tours", "about", "contact"];

export async function seedDefaultSections(acentaId: string): Promise<void> {
  await WebsiteSection.bulkCreate(
    DEFAULT_SEED_ORDER.map((type, index) => ({
      acentaId,
      pageType: "home" as const,
      type,
      position: index,
      isVisible: true,
      config: defaultSectionConfig(type) as unknown as Record<string, unknown>,
    }))
  );
}

export async function seedDefaultNavItems(acentaId: string): Promise<void> {
  await WebsiteNavItem.bulkCreate(
    SYSTEM_NAV_SEED.map((item, index) => ({
      acentaId,
      label: item.label,
      kind: "page" as const,
      target: item.target,
      position: index,
      isVisible: true,
      isSystem: true,
    }))
  );
}

export async function seedDefaultPageMeta(acentaId: string): Promise<void> {
  await WebsitePageMeta.bulkCreate(
    PAGE_TYPES.map((pageType) => ({ acentaId, pageType, seoTitle: null, seoDescription: null }))
  );
}
