import type {
  AgencyDTO,
  BlogCategoryDTO,
  BlogPostDTO,
  BlogTagDTO,
  PublicCampaignCardDTO,
  PublicDemoSiteDTO,
  TourDepartureDTO,
  TourDisplayDiscountDTO,
  TourDTO,
  WebsiteNavItemDTO,
  WebsitePageMetaDTO,
  WebsitePageType,
  WebsiteSectionConfig,
  WebsiteSectionDTO,
  WebsiteSectionType,
  WebsiteTheme,
} from "@turventa/shared";
import { DEMO_SLUG } from "./constants";
import { DIRECTION_PRESETS } from "./customization";
import { DEMO_IMAGE_CREDITS } from "./images.generated";
import { LIB_CREDITS } from "./images.library.generated";
import { decorateCredit, type ImageCredit } from "./credits";

export type { ImageCredit } from "./credits";
import { getCatalog } from "./catalogs";
import { fill, serializeItinerary, type DemoCatalog, type PostSeed, type TourSeed } from "./types";
import { getDemoRatingSummary } from "./reviews";

/** Builds every piece of a demo storefront from two inputs: the agency's
 * branding (the admin's form) and the catalog of its category. Nothing here is
 * stored — dates are relative to today so a demo never goes stale. */

export type DemoSiteConfig = PublicDemoSiteDTO;

export const DEMO_AGENCY_ID = "demo-agency";

export const BUILTIN_CONFIG: DemoSiteConfig = {
  slug: DEMO_SLUG,
  name: "Anadolu Rota Seyahat",
  categoryId: "karma",
  tagline: null,
  description: null,
  logoUrl: null,
  phone: "0850 000 00 00",
  email: "info@anadolurota.example",
  address: "İstiklal Caddesi No:1, Beyoğlu",
  city: "İstanbul",
  instagramUrl: "https://www.instagram.com/",
  facebookUrl: "https://www.facebook.com/",
  websiteUrl: null,
  primaryColor: "#2563EB",
  secondaryColor: "#0B1F4D",
  accentColor: "#38BDF8",
  designDirection: "modern_travel",
};

export function dayIso(offsetDays: number, hour = 9): string {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
}

/* ── slugs ─────────────────────────────────────────────────────────── */

const TR_MAP: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
export function trSlug(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (char) => TR_MAP[char] ?? char)
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ── agency, theme, navigation ─────────────────────────────────────── */

export function buildAgency(config: DemoSiteConfig): AgencyDTO {
  const catalog = getCatalog(config.categoryId);
  return {
    id: DEMO_AGENCY_ID,
    name: config.name,
    slug: config.slug,
    logoUrl: config.logoUrl,
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    description: config.description ?? fill(catalog.blurb, config.name),
    phone: config.phone,
    email: config.email,
    address: config.address,
    city: config.city,
    instagramUrl: config.instagramUrl,
    facebookUrl: config.facebookUrl,
    websiteUrl: config.websiteUrl,
    createdAt: dayIso(-400),
    updatedAt: dayIso(-1),
  };
}

export function buildBaseTheme(config: DemoSiteConfig): WebsiteTheme {
  return {
    designDirection: config.designDirection,
    logoUrl: config.logoUrl,
    logoDarkUrl: null,
    faviconUrl: null,
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    accentColor: config.accentColor,
    backgroundColor: "#FFFFFF",
    headingTextColor: "#101828",
    bodyTextColor: "#475467",
    buttonStyle: "rounded",
    cornerRadius: "lg",
    cardStyle: "shadow",
    contentWidth: "normal",
    spacingDensity: "comfortable",
    headingFont: "fraunces",
    bodyFont: "inter",
    ...DIRECTION_PRESETS[config.designDirection],
  };
}

export function buildNavItems(): WebsiteNavItemDTO[] {
  const items: [string, string][] = [
    ["Turlar", "/turlar"],
    ["Kampanyalar", "/kampanyalar"],
    ["Blog", "/blog"],
    ["Hakkımızda", "/hakkimizda"],
    ["İletişim", "/iletisim"],
  ];
  return items.map(([label, target], index) => ({
    id: `demo-nav-${index}`,
    label,
    kind: "page",
    target,
    position: index,
    isVisible: true,
    isSystem: true,
  }));
}

export function buildPages(config: DemoSiteConfig): Partial<Record<WebsitePageType, WebsitePageMetaDTO>> {
  return {
    home: {
      pageType: "home",
      seoTitle: `${config.name} — Örnek Acente Sitesi`,
      seoDescription: "Turventa ile hazırlanmış örnek bir seyahat acentesi sitesi.",
    },
  };
}

/* ── home page sections ────────────────────────────────────────────── */

const GENERIC_WHY_US = [
  { title: "Küçük Gruplar", description: "Her turda sınırlı sayıda misafirle ilerler, herkese bireysel ilgi gösteririz." },
  { title: "Uzman Rehberler", description: "Bölgeyi yıllardır bilen, alanında deneyimli rehberlerle tanışın." },
  { title: "Şeffaf Fiyat", description: "Gizli ücret yok; dahil olan ve olmayan her kalem önceden net." },
  { title: "Esnek Rezervasyon", description: "Online talep oluşturun, kontenjan anında sizin için ayrılsın." },
  { title: "7/24 Destek", description: "Seyahatiniz boyunca WhatsApp hattımızdan bize ulaşabilirsiniz." },
  { title: "Güvenli Seyahat", description: "Tüm turlarımız seyahat sağlık ve kaza sigortası kapsamındadır." },
];

const GENERIC_FAQ = [
  { question: "Rezervasyon nasıl yapılır?", answer: "Tur sayfasından kalkış tarihinizi ve kişi sayınızı seçip rezervasyon talebi oluşturursunuz. Talebiniz acentemize iletilir, kontenjan sizin için ayrılır ve ekibimiz sizi bilgilendirir." },
  { question: "Ödeme nasıl alınıyor?", answer: "Rezervasyon talebi oluşturmak ücretsizdir. Onay sonrası ödeme planı sizinle paylaşılır; kredi kartı veya havale ile ödeme yapabilirsiniz." },
  { question: "İptal ve değişiklik koşulları nelerdir?", answer: "Kalkıştan 14 gün öncesine kadar yapılan iptallerde ücret iadesi yapılır. Değişiklik talepleriniz için ekibimizle iletişime geçebilirsiniz." },
  { question: "Çocuk indirimi var mı?", answer: "Evet. Çocuk fiyatları turdan tura değişir; tarih seçtiğinizde yetişkin ve çocuk fiyatını rezervasyon kartında görürsünüz." },
  { question: "Kampanya kodunu nerede kullanırım?", answer: "Rezervasyon formunda 'İndirim kodu' alanına kodu yazıp uygula'ya basmanız yeterli. Güncel kampanyalar Kampanyalar sayfasında." },
];

export function buildSections(config: DemoSiteConfig): WebsiteSectionDTO[] {
  const catalog = getCatalog(config.categoryId);
  const name = config.name;
  let position = 0;
  const section = (type: WebsiteSectionType, sectionConfig: WebsiteSectionConfig): WebsiteSectionDTO => {
    position += 1;
    return {
      id: `demo-section-${type}-${position}`,
      type,
      position,
      isVisible: true,
      config: sectionConfig,
      createdAt: dayIso(-120),
      updatedAt: dayIso(-3),
    };
  };

  return [
    section("hero", {
      heading: fill(catalog.hero.heading, name),
      subheading: config.tagline ?? fill(catalog.hero.subheading, name),
      imageUrl: null,
      primaryButtonLabel: "Turları Keşfet",
      primaryButtonTarget: "/turlar",
      secondaryButtonLabel: "Bize Ulaşın",
      secondaryButtonTarget: "/iletisim",
      showSearch: true,
    }),
    section("featured_tours", { heading: "Öne Çıkan Turlar", subheading: "Misafirlerimizin en çok tercih ettiği rotalar.", tourIds: [], limit: 6 }),
    section("destinations", { heading: catalog.destinationsHeading ?? "Popüler Gezi Noktaları" }),
    section("categories", { heading: "Tatil Tarzınıza Göre Keşfedin" }),
    section("promo", {
      heading: fill(catalog.promo.heading, name),
      description: fill(catalog.promo.description, name),
      imageUrl: catalog.promo.image,
      buttonLabel: "Teklif Alın",
      buttonTarget: "/iletisim",
    }),
    section("about", {
      heading: `${name} ile Tanışın`,
      body: config.description ?? fill(catalog.about.body, name),
      imageUrl: catalog.about.image,
    }),
    section("stats", {
      heading: "",
      items: catalog.stats ?? [
        { label: "Yıllık Deneyim", value: "15+" },
        { label: "Mutlu Misafir", value: "8400+" },
        { label: "Farklı Rota", value: "120+" },
        { label: "Misafir Memnuniyeti", value: "%98" },
      ],
    }),
    section("why_us", { heading: `Neden ${name}?`, items: catalog.whyUs ?? GENERIC_WHY_US }),
    section("gallery", { heading: "Rotalarımızdan Kareler", images: catalog.gallery }),
    section("custom_content", {
      heading: fill(catalog.custom.heading, name),
      body: fill(catalog.custom.body, name),
      imageUrl: catalog.custom.image,
      imagePosition: "right",
    }),
    section("faq", { heading: "Sıkça Sorulan Sorular", items: [...(catalog.faq ?? []), ...GENERIC_FAQ].slice(0, 7) }),
    section("whatsapp_cta", {
      heading: "Sorularınız mı var?",
      description: "WhatsApp hattımızdan bize yazın, ekibimiz en kısa sürede dönüş yapsın.",
    }),
    section("contact", { heading: "Bize Ulaşın" }),
  ];
}

/* ── tours ─────────────────────────────────────────────────────────── */

function toTour(seed: TourSeed, index: number): TourDTO {
  const firstDeparture = seed.departures[0]?.offset ?? 7;
  return {
    id: seed.id,
    acentaId: DEMO_AGENCY_ID,
    name: seed.name,
    slug: seed.slug,
    shortDescription: seed.shortDescription,
    description: seed.description,
    location: seed.location,
    categoryId: `demo-category-${trSlug(seed.category)}`,
    category: seed.category,
    pricePerPerson: seed.price,
    currency: "TRY",
    durationDays: seed.days,
    durationNights: seed.nights,
    capacity: seed.capacity,
    startDate: dayIso(firstDeparture),
    endDate: dayIso(firstDeparture + Math.max(seed.days - 1, 0)),
    coverImageUrl: seed.cover,
    galleryImages: seed.gallery,
    included: seed.included.join("\n"),
    excluded: seed.excluded.join("\n"),
    itinerary: serializeItinerary(seed.itinerary),
    importantInfo: seed.importantInfo,
    status: "published",
    createdAt: dayIso(-90 + index),
    updatedAt: dayIso(-2),
  };
}

export function buildTours(catalog: DemoCatalog): TourDTO[] {
  return catalog.tours.map((seed, index) => {
    const rating = getDemoRatingSummary(seed.slug);
    return { ...toTour(seed, index), ratingAverage: rating.average, ratingCount: rating.count };
  });
}

export function buildDepartures(catalog: DemoCatalog, tourSlug: string): TourDepartureDTO[] {
  const seed = catalog.tours.find((item) => item.slug === tourSlug);
  if (!seed) return [];
  return seed.departures.map((departure, index) => {
    const adultPrice = seed.price + (departure.priceDelta ?? 0);
    const seatsLeft = departure.seatsLeft ?? Math.max(seed.capacity - 3 - index * 2, 6);
    return {
      id: `${seed.id}-dep-${index + 1}`,
      tourId: seed.id,
      startDate: dayIso(departure.offset),
      endDate: dayIso(departure.offset + Math.max(seed.days - 1, 0)),
      capacity: seed.capacity,
      adultPrice,
      childPrice: Math.round(adultPrice * (1 - seed.childDiscount)),
      status: departure.cancelled ? "cancelled" : "active",
      meetingPoint: seed.location.split(" / ")[0] + " — merkez buluşma noktası",
      bookedCount: seed.capacity - seatsLeft,
      remainingCapacity: seatsLeft,
      createdAt: dayIso(-30),
      updatedAt: dayIso(-1),
    } satisfies TourDepartureDTO;
  });
}

/* ── campaigns ─────────────────────────────────────────────────────── */

export function buildCampaigns(catalog: DemoCatalog): PublicCampaignCardDTO[] {
  const tours = catalog.tours;
  const ref = (seed: TourSeed) => ({ id: seed.id, name: seed.name, slug: seed.slug });
  const campaigns: PublicCampaignCardDTO[] = [
    {
      id: "demo-campaign-erken",
      name: "Erken Rezervasyon Fırsatı",
      description: "Kalkıştan en az 3 hafta önce rezervasyon talebi oluşturan misafirlerimize tüm turlarda %15 indirim.",
      shortPromoText: "Tüm turlarda %15 erken rezervasyon indirimi",
      bannerImageUrl: catalog.promo.image,
      discountType: "percentage",
      discountValue: 15,
      maxDiscountAmount: 2500,
      minimumAmount: 3000,
      endAt: dayIso(21, 23),
      appliesToAllTours: true,
      requiresCode: false,
      terms: "Kampanya diğer indirimlerle birleştirilemez. İndirim tutarı en fazla ₺2.500 ile sınırlıdır.",
      tours: [],
      publicCodes: ["ERKEN15"],
    },
  ];
  if (tours.length >= 2) {
    campaigns.push({
      id: "demo-campaign-hosgeldin",
      name: "Hoş Geldin Fırsatı",
      description: `${tours[0].name} ve ${tours[1].name} için rezervasyon sırasında kodu girerek ₺500 indirim kazanın.`,
      shortPromoText: "Seçili turlarda kodla ₺500 indirim",
      bannerImageUrl: tours[0].cover,
      discountType: "fixed",
      discountValue: 500,
      maxDiscountAmount: null,
      minimumAmount: 3000,
      endAt: dayIso(35, 23),
      appliesToAllTours: false,
      requiresCode: true,
      terms: "Yalnızca belirtilen turlarda geçerlidir. Kod kişi başına bir kez kullanılabilir.",
      tours: [ref(tours[0]), ref(tours[1])],
      publicCodes: ["HOSGELDIN500"],
    });
  }
  if (tours.length >= 4) {
    campaigns.push({
      id: "demo-campaign-sezon",
      name: "Sezon Fırsatı %10",
      description: `${tours[2].name} ve ${tours[3].name} turlarında sezona özel %10 indirim.`,
      shortPromoText: "Seçili turlarda %10 indirim",
      bannerImageUrl: tours[2].cover,
      discountType: "percentage",
      discountValue: 10,
      maxDiscountAmount: null,
      minimumAmount: null,
      endAt: dayIso(14, 23),
      appliesToAllTours: false,
      requiresCode: false,
      terms: null,
      tours: [ref(tours[2]), ref(tours[3])],
      publicCodes: [],
    });
  }
  return campaigns;
}

export function buildTourDiscounts(catalog: DemoCatalog, tourIds: string[]): Record<string, TourDisplayDiscountDTO> {
  const campaigns = buildCampaigns(catalog);
  const map: Record<string, TourDisplayDiscountDTO> = {};
  for (const tourId of tourIds) {
    const specific = campaigns.find((campaign) => !campaign.appliesToAllTours && campaign.tours.some((t) => t.id === tourId));
    const campaign = specific ?? campaigns[0];
    map[tourId] = {
      tourId,
      campaignId: campaign.id,
      campaignName: campaign.name,
      shortPromoText: campaign.shortPromoText ?? campaign.name,
      discountType: campaign.discountType,
      discountValue: campaign.discountValue,
      maxDiscountAmount: campaign.maxDiscountAmount,
      endAt: campaign.endAt,
      requiresCode: campaign.requiresCode,
    };
  }
  return map;
}

/* ── blog ──────────────────────────────────────────────────────────── */

export function buildBlogCategories(catalog: DemoCatalog): BlogCategoryDTO[] {
  return catalog.blogCategories.map((category) => ({
    id: `demo-bc-${trSlug(category.name)}`,
    scope: "agency",
    name: category.name,
    slug: trSlug(category.name),
    description: category.description,
    postCount: catalog.posts.filter((post) => post.category === category.name).length,
  }));
}

export function buildBlogTags(catalog: DemoCatalog): BlogTagDTO[] {
  const counts = new Map<string, number>();
  for (const post of catalog.posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()].map(([tag, count]) => ({ id: `demo-bt-${trSlug(tag)}`, scope: "agency", name: tag, slug: trSlug(tag), postCount: count }));
}

function toPost(seed: PostSeed, index: number): BlogPostDTO {
  return {
    id: `demo-post-${index + 1}`,
    scope: "agency",
    title: seed.title,
    slug: seed.slug,
    excerpt: seed.excerpt,
    coverImageUrl: seed.cover,
    coverImageAlt: seed.title,
    status: "published",
    publishedAt: dayIso(-seed.daysAgo),
    updatedAt: dayIso(-seed.daysAgo),
    readMinutes: seed.minutes,
    category: { id: `demo-bc-${trSlug(seed.category)}`, name: seed.category, slug: trSlug(seed.category) },
    tags: seed.tags.map((tag) => ({ id: `demo-bt-${trSlug(tag)}`, name: tag, slug: trSlug(tag) })),
    body: seed.body,
    seoTitle: seed.title,
    seoDescription: seed.excerpt,
    createdAt: dayIso(-seed.daysAgo),
  };
}

export function buildPosts(catalog: DemoCatalog): BlogPostDTO[] {
  return catalog.posts.map(toPost);
}

/* ── booking lookup ────────────────────────────────────────────────── */

export function buildBookingLookup(catalog: DemoCatalog, reference: string) {
  const seed = catalog.tours[0];
  const amountBeforeDiscount = seed.price * 2 + Math.round(seed.price * (1 - seed.childDiscount));
  const discountAmount = Math.min(Math.round(amountBeforeDiscount * 0.15), 2500);
  return {
    reference: reference.toUpperCase(),
    tourName: seed.name,
    tourLocation: seed.location,
    tourCoverImageUrl: seed.cover,
    departureStartDate: dayIso(seed.departures[1]?.offset ?? 20),
    departureEndDate: dayIso((seed.departures[1]?.offset ?? 20) + Math.max(seed.days - 1, 0)),
    participantCount: 3,
    adultCount: 2,
    childCount: 1,
    amountBeforeDiscount,
    discountAmount,
    totalPrice: amountBeforeDiscount - discountAmount,
    currency: "TRY",
    status: "confirmed" as const,
    createdAt: dayIso(-2),
  };
}

/* ── photograph credits ────────────────────────────────────────────── */

function fileNameOf(source: string): string {
  try {
    return decodeURIComponent(source.split("/wiki/File:")[1] ?? "").replace(/ /g, "_");
  } catch {
    return "";
  }
}

const ALL_CREDITS: { credit: ImageCredit; file: string }[] = [...DEMO_IMAGE_CREDITS, ...LIB_CREDITS].map((raw) => ({ credit: decorateCredit(raw), file: fileNameOf(raw.source) }));

/** Every photograph the demos can show, for the site-wide credits page. */
export function buildAllCredits(): ImageCredit[] {
  return ALL_CREDITS.map(({ credit }) => credit).sort((a, b) => a.title.localeCompare(b.title, "tr"));
}

/** The credits of the photographs this catalog actually shows. */
export function buildCredits(config: DemoSiteConfig): ImageCredit[] {
  const catalog = getCatalog(config.categoryId);
  const urls = new Set<string>();
  const add = (url: string | null | undefined) => url && urls.add(url);
  for (const tourSeed of catalog.tours) {
    add(tourSeed.cover);
    tourSeed.gallery.forEach(add);
  }
  catalog.posts.forEach((post) => add(post.cover));
  [catalog.about.image, catalog.promo.image, catalog.custom.image].forEach(add);
  catalog.gallery.forEach((item) => add(item.url));

  const decoded = [...urls].map((url) => {
    try {
      return decodeURIComponent(url).replace(/ /g, "_");
    } catch {
      return url;
    }
  });
  const used: ImageCredit[] = [];
  for (const { credit, file } of ALL_CREDITS) {
    if (file && decoded.some((url) => url.includes(`/${file}/`) || url.includes(`/${file}?`))) used.push(credit);
  }
  return used;
}
