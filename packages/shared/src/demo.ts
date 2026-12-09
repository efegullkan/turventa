import type { WebsiteDesignDirection } from "./types";

/** Prospect demo sites live at /agency/onizleme-<name>. Real agencies can never
 * claim a slug with this prefix (the API reserves it), so the storefront can
 * tell a demo from an agency by the slug alone. */
export const DEMO_SITE_SLUG_PREFIX = "onizleme-";

export interface DemoCategoryInfo {
  id: string;
  name: string;
  /** One line shown on the admin form's category cards. */
  description: string;
  /** What the demo will contain, for the admin's confidence before creating it. */
  includes: string;
  /** Colours the form pre-selects for this kind of agency (the admin can change them). */
  suggestedColors: { primary: string; secondary: string; accent: string };
  suggestedDirection: WebsiteDesignDirection;
}

/** The kinds of agency a demo can be built for. The tours, blog posts, photographs
 * and campaigns of each live in apps/web/lib/demo/catalogs; the API only stores
 * the id. */
export const DEMO_CATEGORIES: DemoCategoryInfo[] = [
  {
    id: "kultur-yurtici",
    name: "Yurtiçi Kültür Turları",
    description: "Antik kentler, tarihi şehirler ve Anadolu'nun kültür rotaları",
    includes: "Kapadokya, Efes, Mardin, İstanbul, Çanakkale, Safranbolu, Kars–Ani",
    suggestedColors: { primary: "#B4532A", secondary: "#2B1810", accent: "#E9B872" },
    suggestedDirection: "premium_travel",
  },
  {
    id: "trekking-doga",
    name: "Trekking & Doğa Yürüyüşleri",
    description: "Zirve tırmanışları, uzun yürüyüş rotaları ve kamp programları",
    includes: "Kaçkarlar, Likya Yolu, Aladağlar, Göller Yöresi, Ihlara",
    suggestedColors: { primary: "#2F7D4F", secondary: "#10281D", accent: "#F2A93B" },
    suggestedDirection: "adventure_discovery",
  },
  {
    id: "uzak-dogu",
    name: "Uzak Doğu Turları",
    description: "Tayland, Bali, Vietnam, Japonya ve Güneydoğu Asya rotaları",
    includes: "Tayland, Bali, Vietnam, Japonya, Singapur–Malezya, Angkor",
    suggestedColors: { primary: "#C2263B", secondary: "#2A0F1B", accent: "#F3C14B" },
    suggestedDirection: "premium_travel",
  },
  {
    id: "avrupa",
    name: "Avrupa Şehir & Kültür Turları",
    description: "Kıta Avrupası'nın klasik şehirleri ve kültür başkentleri",
    includes: "İtalya, Paris, Orta Avrupa, İspanya, Balkanlar, Londra–İskoçya",
    suggestedColors: { primary: "#2B4BDB", secondary: "#0B1F4D", accent: "#E9B872" },
    suggestedDirection: "modern_travel",
  },
  {
    id: "karadeniz-kafkasya",
    name: "Karadeniz & Kafkasya",
    description: "Yaylalar, Sümela ve Gürcistan–Azerbaycan rotaları",
    includes: "Yaylalar, Sümela–Trabzon, Gürcistan, Batum, Bakü–Şeki",
    suggestedColors: { primary: "#0F7B5F", secondary: "#08302A", accent: "#F2C14E" },
    suggestedDirection: "modern_travel",
  },
  {
    id: "deniz-tekne",
    name: "Mavi Yolculuk & Deniz Turları",
    description: "Gulet turları, koylar ve Ege–Akdeniz adaları",
    includes: "Bodrum, Fethiye–Göcek, Kaş–Kekova, Datça, Ayvalık, Rodos",
    suggestedColors: { primary: "#0891B2", secondary: "#083344", accent: "#FCD34D" },
    suggestedDirection: "modern_travel",
  },
  {
    id: "kayak-kis",
    name: "Kayak & Kış Turları",
    description: "Kayak merkezleri, kış festivalleri ve karlı rotalar",
    includes: "Uludağ, Erciyes, Palandöken, Sarıkamış, Bansko",
    suggestedColors: { primary: "#2E6FDB", secondary: "#0D2240", accent: "#7DD3FC" },
    suggestedDirection: "adventure_discovery",
  },
  {
    id: "balayi-luks",
    name: "Balayı & Lüks Tatil",
    description: "Ada tatilleri, butik oteller ve özel organizasyonlar",
    includes: "Maldivler, Santorini–Mykonos, Dubai, Seyşeller, Amalfi",
    suggestedColors: { primary: "#B8860B", secondary: "#1C1917", accent: "#F5D68A" },
    suggestedDirection: "premium_travel",
  },
  {
    id: "safari-afrika",
    name: "Afrika & Safari Turları",
    description: "Vahşi yaşam safarileri, Fas ve Nil rotaları",
    includes: "Kenya, Tanzanya, Fas, Mısır, Cape Town, Zanzibar",
    suggestedColors: { primary: "#C0662B", secondary: "#2D1B0E", accent: "#F4C95D" },
    suggestedDirection: "adventure_discovery",
  },
  {
    id: "gastronomi",
    name: "Gastronomi & Şarap Turları",
    description: "Lezzet rotaları, şarap yolları ve yerel mutfak deneyimleri",
    includes: "Gaziantep–Şanlıurfa, Alaçatı–Bozcaada, İstanbul, Toskana, Kakheti",
    suggestedColors: { primary: "#9F1D35", secondary: "#2B0E16", accent: "#E9B872" },
    suggestedDirection: "premium_travel",
  },
  {
    id: "karma",
    name: "Karma Acente (Genel Vitrin)",
    description: "Her türden tur satan, genel bir yurtiçi acente",
    includes: "Kapadokya, Pamukkale, Efes, İstanbul, Karadeniz, Likya, Mardin, Bodrum",
    suggestedColors: { primary: "#2563EB", secondary: "#0B1F4D", accent: "#38BDF8" },
    suggestedDirection: "modern_travel",
  },
];

export function getDemoCategoryInfo(id: string): DemoCategoryInfo | undefined {
  return DEMO_CATEGORIES.find((category) => category.id === id);
}

/** What the storefront needs to render a demo — never includes the admin's private note. */
export interface PublicDemoSiteDTO {
  slug: string;
  name: string;
  categoryId: string;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  websiteUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  designDirection: WebsiteDesignDirection;
}

export interface DemoSiteDTO extends PublicDemoSiteDTO {
  id: string;
  /** Private: who it was prepared for, what was promised. Only admins see it. */
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The body the admin form sends for create and update. */
export interface DemoSiteInput {
  name: string;
  categoryId: string;
  tagline?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  website?: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  designDirection: WebsiteDesignDirection;
  note?: string | null;
}
