import type { WebsiteSectionConfig, WebsiteSectionType } from "@turventa/shared";
import { AppError } from "./app-error";

export const SECTION_TYPES: WebsiteSectionType[] = [
  "hero",
  "featured_tours",
  "categories",
  "destinations",
  "promo",
  "about",
  "why_us",
  "stats",
  "gallery",
  "faq",
  "whatsapp_cta",
  "contact",
  "custom_content",
];

export const SECTION_LABELS_TR: Record<WebsiteSectionType, string> = {
  hero: "Kapak Alanı",
  featured_tours: "Öne Çıkan Turlar",
  categories: "Popüler Kategoriler",
  destinations: "Gezi Noktası Kartları",
  promo: "Kampanya / Özel Teklif",
  about: "Acente Tanıtımı",
  why_us: "Neden Bizi Seçmelisiniz?",
  stats: "İstatistikler",
  gallery: "Görsel Galeri",
  faq: "Sık Sorulan Sorular",
  whatsapp_cta: "WhatsApp İletişim Alanı",
  contact: "İletişim Bilgileri",
  custom_content: "Özel Metin ve Görsel",
};

function isUploadedImageUrl(value: unknown): value is string | null {
  if (value === null || value === undefined) return true;
  return typeof value === "string" && value.includes("/uploads/");
}

function isInternalOrExternalTarget(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.startsWith("/")) return true;
  return /^https:\/\//i.test(value) || /^http:\/\//i.test(value);
}

function str(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.slice(0, maxLength);
}

const MAX_LIST_ITEMS = 12;

export function defaultSectionConfig(type: WebsiteSectionType): WebsiteSectionConfig {
  switch (type) {
    case "hero":
      return {
        heading: "Hayalindeki yolculuk burada başlıyor.",
        subheading: "Özenle hazırlanmış turlarla keşfe çıkın; biz planlarız, siz keyfini çıkarın.",
        imageUrl: null,
        primaryButtonLabel: "Turları Keşfet",
        primaryButtonTarget: "/turlar",
        secondaryButtonLabel: "Bize Ulaşın",
        secondaryButtonTarget: "/iletisim",
        showSearch: true,
      };
    case "featured_tours":
      return { heading: "Öne Çıkan Turlar", subheading: "En çok tercih edilen turlarımızla tanışın.", tourIds: [], limit: 3 };
    case "categories":
      return { heading: "Kategoriye Göre Keşfedin" };
    case "destinations":
      return { heading: "Popüler Gezi Noktaları" };
    case "promo":
      return { heading: "Özel Fırsat", description: "", imageUrl: null, buttonLabel: "İncele", buttonTarget: "/turlar" };
    case "about":
      return { heading: "Hakkımızda", body: "", imageUrl: null };
    case "why_us":
      return {
        heading: "Neden Bizi Tercih Etmelisiniz?",
        items: [
          { title: "Güvenilir Hizmet", description: "Yıllardır kusursuz bir seyahat deneyimi sunuyoruz." },
          { title: "Profesyonel Rehberler", description: "Alanında uzman, deneyimli rehberlerimizle keşfedin." },
          { title: "Kolay Rezervasyon", description: "Birkaç adımda rezervasyonunuzu tamamlayın." },
        ],
      };
    case "stats":
      return { heading: "Rakamlarla Biz", items: [] };
    case "gallery":
      return { heading: "Görsel Galeri", images: [] };
    case "faq":
      return { heading: "Sık Sorulan Sorular", items: [] };
    case "whatsapp_cta":
      return { heading: "Hemen Yazın", description: "Sorularınız için WhatsApp üzerinden bize ulaşın." };
    case "contact":
      return { heading: "İletişim" };
    case "custom_content":
      return { heading: "", body: "", imageUrl: null, imagePosition: "right" };
  }
}

/** Validates (and strips down to only known fields) a section's config,
 * based on its type. Unknown section types are rejected before this is even
 * called (see website-sections.service.ts). Every field is bounded in
 * length and every image/link field is checked the same way the theme
 * validator checks them — nothing here is trusted as-is from the client. */
export function validateSectionConfig(type: WebsiteSectionType, input: unknown): WebsiteSectionConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;

  switch (type) {
    case "hero": {
      const imageUrl = raw.imageUrl;
      if (!isUploadedImageUrl(imageUrl)) throw new AppError("Geçersiz kapak görseli.", 422);
      const primaryTarget = str(raw.primaryButtonTarget, 500) || "/turlar";
      const secondaryTarget = str(raw.secondaryButtonTarget, 500) || "/iletisim";
      if (!isInternalOrExternalTarget(primaryTarget) || !isInternalOrExternalTarget(secondaryTarget)) {
        throw new AppError("Buton bağlantıları geçersiz.", 422);
      }
      return {
        heading: str(raw.heading, 120),
        subheading: str(raw.subheading, 240),
        imageUrl: (imageUrl as string | null) ?? null,
        primaryButtonLabel: str(raw.primaryButtonLabel, 40),
        primaryButtonTarget: primaryTarget,
        secondaryButtonLabel: str(raw.secondaryButtonLabel, 40),
        secondaryButtonTarget: secondaryTarget,
        showSearch: Boolean(raw.showSearch),
      };
    }
    case "featured_tours": {
      const tourIds = Array.isArray(raw.tourIds) ? raw.tourIds.filter((id) => typeof id === "string").slice(0, 12) : [];
      const limit = Number(raw.limit);
      return {
        heading: str(raw.heading, 120),
        subheading: str(raw.subheading, 240),
        tourIds,
        limit: Number.isInteger(limit) && limit > 0 && limit <= 12 ? limit : 3,
      };
    }
    case "categories":
      return { heading: str(raw.heading, 120) };
    case "destinations":
      return { heading: str(raw.heading, 120) };
    case "promo": {
      const imageUrl = raw.imageUrl;
      if (!isUploadedImageUrl(imageUrl)) throw new AppError("Geçersiz kampanya görseli.", 422);
      const target = str(raw.buttonTarget, 500) || "/turlar";
      if (!isInternalOrExternalTarget(target)) throw new AppError("Buton bağlantısı geçersiz.", 422);
      return {
        heading: str(raw.heading, 120),
        description: str(raw.description, 300),
        imageUrl: (imageUrl as string | null) ?? null,
        buttonLabel: str(raw.buttonLabel, 40),
        buttonTarget: target,
      };
    }
    case "about": {
      const imageUrl = raw.imageUrl;
      if (!isUploadedImageUrl(imageUrl)) throw new AppError("Geçersiz görsel.", 422);
      return { heading: str(raw.heading, 120), body: str(raw.body, 2000), imageUrl: (imageUrl as string | null) ?? null };
    }
    case "why_us": {
      const items = Array.isArray(raw.items) ? raw.items : [];
      return {
        heading: str(raw.heading, 120),
        items: items.slice(0, MAX_LIST_ITEMS).map((item) => ({
          title: str((item as Record<string, unknown>)?.title, 60),
          description: str((item as Record<string, unknown>)?.description, 200),
        })),
      };
    }
    case "stats": {
      const items = Array.isArray(raw.items) ? raw.items : [];
      return {
        heading: str(raw.heading, 120),
        items: items.slice(0, 6).map((item) => ({
          label: str((item as Record<string, unknown>)?.label, 60),
          value: str((item as Record<string, unknown>)?.value, 20),
        })),
      };
    }
    case "gallery": {
      const images = Array.isArray(raw.images) ? raw.images : [];
      return {
        heading: str(raw.heading, 120),
        images: images
          .slice(0, 24)
          .filter((img) => isUploadedImageUrl((img as Record<string, unknown>)?.url))
          .map((img) => ({
            url: String((img as Record<string, unknown>).url),
            alt: str((img as Record<string, unknown>)?.alt, 150),
          })),
      };
    }
    case "faq": {
      const items = Array.isArray(raw.items) ? raw.items : [];
      return {
        heading: str(raw.heading, 120),
        items: items.slice(0, MAX_LIST_ITEMS).map((item) => ({
          question: str((item as Record<string, unknown>)?.question, 150),
          answer: str((item as Record<string, unknown>)?.answer, 600),
        })),
      };
    }
    case "whatsapp_cta":
      return { heading: str(raw.heading, 120), description: str(raw.description, 240) };
    case "contact":
      return { heading: str(raw.heading, 120) };
    case "custom_content": {
      const imageUrl = raw.imageUrl;
      if (!isUploadedImageUrl(imageUrl)) throw new AppError("Geçersiz görsel.", 422);
      const imagePosition = raw.imagePosition === "left" ? "left" : "right";
      return {
        heading: str(raw.heading, 120),
        body: str(raw.body, 2000),
        imageUrl: (imageUrl as string | null) ?? null,
        imagePosition,
      };
    }
    default:
      throw new AppError("Bilinmeyen bölüm türü.", 422);
  }
}

/** Returns a human-readable reason a *visible* section can't publish yet
 * (e.g. a gallery with zero images), or null when it's publish-ready.
 * Hidden sections are never checked — toggling visibility off is the
 * documented way to keep an unfinished section around without blocking
 * publish. */
export function getSectionPublishIssue(type: WebsiteSectionType, config: WebsiteSectionConfig): string | null {
  switch (type) {
    case "hero":
      return "heading" in config && config.heading.trim() ? null : "Kapak alanı için bir başlık girin.";
    case "promo":
      return "heading" in config && config.heading.trim() ? null : "Kampanya bölümü için bir başlık girin.";
    case "about":
      return "body" in config && config.body.trim() ? null : "Acente tanıtımı bölümü için bir metin girin.";
    case "why_us":
      return "items" in config && config.items.length > 0 ? null : "En az bir özellik ekleyin.";
    case "stats":
      return "items" in config && config.items.length > 0 ? null : "En az bir istatistik ekleyin.";
    case "gallery":
      return "images" in config && config.images.length > 0 ? null : "En az bir görsel ekleyin.";
    case "faq":
      return "items" in config && config.items.length > 0 ? null : "En az bir soru-cevap ekleyin.";
    case "custom_content":
      return "body" in config && config.body.trim() ? null : "Özel bölüm için bir metin girin.";
    case "featured_tours":
    case "categories":
    case "destinations":
    case "whatsapp_cta":
    case "contact":
      return null;
  }
}
