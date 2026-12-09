import type {
  AgencyDTO,
  AgencyDepartureDTO,
  AgencyTourReviewDTO,
  AssetDTO,
  BlogPostDTO,
  BookingPaymentDTO,
  BookingStatus,
  BookingStatusHistoryDTO,
  CampaignDTO,
  CampaignDetailDTO,
  CustomerActivityDTO,
  CustomerDTO,
  CustomerTaskDTO,
  NotificationDTO,
  PackageDTO,
  PaymentStatus,
  TourCategoryDTO,
  TourDTO,
  TourDepartureDTO,
  UserDTO,
} from "@turventa/shared";
import { ALL_PERMISSIONS } from "@turventa/shared";
import { DEMO_IMAGES as I } from "@/lib/demo/images.generated";
import { getCatalog } from "@/lib/demo/catalogs";
import { getDemoReviewsPage } from "@/lib/demo/reviews";
import {
  BUILTIN_CONFIG,
  buildAgency,
  buildCampaigns,
  buildDepartures,
  buildPosts,
  buildTours,
  dayIso,
  trSlug,
} from "@/lib/demo/engine";
import type { BookingListItem } from "@/lib/types";

/** Everything the demo dashboard "knows": one fictional agency with a year of
 * plausible activity. Generated once per page load from a fixed seed, with all
 * dates relative to today, so the numbers are stable while you click around
 * and always look current. */

const DAY = 86_400_000;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Ayşe", "Mehmet", "Fatma", "Mustafa", "Zeynep", "Ahmet", "Elif", "Emre", "Selin", "Burak", "Derya", "Can", "Gamze", "Tolga", "Merve", "Kerem", "Pelin", "Onur", "Sibel", "Barış", "Nehir", "Okan", "Aylin", "Murat", "Cansu", "Hasan", "Ebru", "Serkan", "Deniz", "Ceren", "Volkan", "Işıl", "Kaan", "Buse", "Yusuf", "Naz", "Eren", "Gizem", "Orhan", "Sevgi", "Tuna", "Melis", "Levent", "Aslı", "Cem", "Dilara", "Ufuk", "Hande"];
const LAST = ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Aydın", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Erdoğan", "Koç", "Kurt", "Özdemir", "Polat", "Korkmaz", "Güneş", "Aksoy", "Tekin", "Acar", "Bulut", "Yıldız", "Karaca", "Özkan", "Taş", "Güler", "Bayram", "Turan", "Ateş", "Uçar", "Sönmez", "Yavuz", "Çakır", "Bozkurt", "Toprak", "Soylu", "Ergin", "Kaplan", "Altun", "Duman", "Işık", "Avcı", "Başar", "Coşkun", "Önal", "Karataş"];
const CITIES = ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Eskişehir", "Kocaeli", "Adana", "Konya", "Gaziantep", "Mersin", "Samsun"];
const TAGS = [[], [], ["VIP"], ["Grup"], ["Erken rezervasyon"], ["Aile"], [], ["Kurumsal"], []];

const AGENCY_ID = "demo-agency";
const USER_ID = "demo-user-owner";

export interface DemoWorld {
  agency: AgencyDTO;
  user: UserDTO;
  members: UserDTO[];
  packages: PackageDTO[];
  tours: TourDTO[];
  departuresByTour: Record<string, TourDepartureDTO[]>;
  agencyDepartures: AgencyDepartureDTO[];
  categories: TourCategoryDTO[];
  customers: CustomerDTO[];
  bookings: BookingListItem[];
  history: Record<string, BookingStatusHistoryDTO[]>;
  payments: Record<string, BookingPaymentDTO[]>;
  activities: Record<string, CustomerActivityDTO[]>;
  tasks: CustomerTaskDTO[];
  campaigns: CampaignDTO[];
  campaignDetails: Record<string, CampaignDetailDTO>;
  reviews: AgencyTourReviewDTO[];
  notifications: NotificationDTO[];
  posts: BlogPostDTO[];
  assets: AssetDTO[];
  /** Everything the demo agency has uploaded (tour, blog and site images together). */
  storageUsedBytes: number;
}

let cached: DemoWorld | null = null;
let livePackages: PackageDTO[] | null = null;

/** The plans as the platform admin has them right now (prices, limits, features),
 * so the demo's "Plan & Ödeme" page never shows numbers that differ from the real
 * ones. Until they are known the built-in defaults below stand in. */
export function setDemoPackages(packages: PackageDTO[]): void {
  livePackages = packages.length > 0 ? packages : null;
  cached = null;
}

export function getWorld(): DemoWorld {
  if (!cached) cached = buildWorld();
  return cached;
}

function buildPackages(): PackageDTO[] {
  if (livePackages) return livePackages;
  const stamp = dayIso(-300);
  const base = { currency: "TRY", isActive: true, createdAt: stamp, updatedAt: stamp };
  return [
    {
      ...base,
      id: "demo-pkg-baslangic",
      name: "Başlangıç",
      description: "Yeni başlayan acenteler için temel özellikler.",
      monthlyPrice: 799,
      yearlyPrice: 7990,
      maxTours: 10,
      maxUsers: 2,
      maxCampaigns: 2,
      maxBlogPosts: 0,
      maxStorageMb: 500,
      customDomainEnabled: false,
      features: { blog: false, calendar: false, reviewReplies: false, premiumDesigns: false, advancedReports: false, removeBranding: false },
    },
    {
      ...base,
      id: "demo-pkg-profesyonel",
      name: "Profesyonel",
      description: "Büyüyen acenteler için genişletilmiş limitler ve raporlama.",
      monthlyPrice: 1499,
      yearlyPrice: 14990,
      maxTours: 50,
      maxUsers: 10,
      maxCampaigns: 15,
      maxBlogPosts: 50,
      maxStorageMb: 2048,
      customDomainEnabled: true,
      features: { removeBranding: false },
    },
    {
      ...base,
      id: "demo-pkg-kurumsal",
      name: "Kurumsal",
      description: "Limitsiz tur ve kullanıcı ile kurumsal acenteler için.",
      monthlyPrice: 2499,
      yearlyPrice: 24990,
      maxTours: null,
      maxUsers: null,
      maxCampaigns: null,
      maxBlogPosts: null,
      maxStorageMb: 5120,
      customDomainEnabled: true,
      features: { removeBranding: true },
    },
  ];
}

function buildWorld(): DemoWorld {
  const rng = mulberry32(20261107);
  const now = Date.now();
  const agency: AgencyDTO = { ...buildAgency({ ...BUILTIN_CONFIG }), id: AGENCY_ID };

  const stamp = dayIso(-300);
  const user: UserDTO = {
    id: USER_ID,
    acentaId: AGENCY_ID,
    firstName: "Deniz",
    lastName: "Yıldırım",
    email: "deniz@anadolurota.example",
    role: "admin",
    permissions: ALL_PERMISSIONS,
    isActive: true,
    emailVerified: true,
    lastLoginAt: dayIso(0, 8),
    createdAt: stamp,
    updatedAt: stamp,
  };
  const members: UserDTO[] = [
    user,
    { ...user, id: "demo-user-2", firstName: "Zeynep", lastName: "Kaya", email: "zeynep@anadolurota.example", role: "member", permissions: ["bookings.view", "bookings.manage", "customers.view", "customers.manage", "tours.view"], lastLoginAt: dayIso(-1, 17) },
    { ...user, id: "demo-user-3", firstName: "Mert", lastName: "Aydın", email: "mert@anadolurota.example", role: "member", permissions: ["tours.view", "tours.manage", "campaigns.view", "reports.view"], lastLoginAt: dayIso(-3, 11) },
  ];

  /* ── tours & departures ──────────────────────────────────────────── */
  const catalog = getCatalog("karma");
  const withPast = {
    ...catalog,
    tours: catalog.tours.map((seed) => ({
      ...seed,
      departures: [...seed.departures, { offset: -27, seatsLeft: 2 }, { offset: -58, seatsLeft: 0 }],
    })),
  };
  const tours: TourDTO[] = buildTours(withPast).map((tour, index) => ({
    ...tour,
    acentaId: AGENCY_ID,
    // occupancy on the overview divides by this, so it spans every departure
    capacity: withPast.tours[index].capacity * withPast.tours[index].departures.filter((d) => !d.cancelled).length,
    // one tour still being prepared, so the status filters have something to show
    status: index === withPast.tours.length - 1 ? "draft" : tour.status,
  }));

  const departuresByTour: Record<string, TourDepartureDTO[]> = {};
  const agencyDepartures: AgencyDepartureDTO[] = [];
  for (const tour of tours) {
    const list = buildDepartures(withPast, tour.slug);
    departuresByTour[tour.id] = list;
    for (const dep of list) {
      const ended = new Date(dep.endDate).getTime() < now;
      let bucket: AgencyDepartureDTO["bucket"] = "upcoming";
      if (dep.status === "cancelled") bucket = "cancelled";
      else if (ended) bucket = "past";
      else if (dep.remainingCapacity === 0) bucket = "full";
      else if (dep.remainingCapacity / dep.capacity <= 0.25) bucket = "near_full";
      agencyDepartures.push({ ...dep, tourName: tour.name, tourSlug: tour.slug, bucket });
    }
  }

  const categoryNames = Array.from(new Set(tours.map((tour) => tour.category)));
  const categories: TourCategoryDTO[] = categoryNames.map((name) => ({
    id: `demo-category-${trSlug(name)}`,
    name,
    tourCount: tours.filter((tour) => tour.category === name).length,
    createdAt: stamp,
    updatedAt: stamp,
  }));

  /* ── customers ───────────────────────────────────────────────────── */
  const customerCount = 54;
  const customers: CustomerDTO[] = Array.from({ length: customerCount }, (_, i) => {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 7 + 3) % LAST.length];
    const slug = `${trSlug(first)}.${trSlug(last)}`;
    return {
      id: `demo-customer-${i + 1}`,
      acentaId: AGENCY_ID,
      firstName: first,
      lastName: last,
      email: `${slug}@example.com`,
      phone: `05${30 + Math.floor(rng() * 20)} ${String(100 + Math.floor(rng() * 899))} ${String(10 + Math.floor(rng() * 89))} ${String(10 + Math.floor(rng() * 89))}`,
      city: CITIES[Math.floor(rng() * CITIES.length)],
      source: rng() < 0.7 ? "website" : "manual",
      tags: TAGS[Math.floor(rng() * TAGS.length)],
      createdAt: dayIso(-Math.floor(rng() * 200) - 5),
      updatedAt: dayIso(-Math.floor(rng() * 5)),
    };
  });

  /* ── bookings, one departure at a time ───────────────────────────── */
  const draft: BookingListItem[] = [];
  const customerPool = customerCount - 9; // the last few customers never booked
  for (const tour of tours) {
    if (tour.status !== "published") continue;
    for (const dep of departuresByTour[tour.id]) {
      let placed = 0;
      const target = dep.bookedCount;
      const start = new Date(dep.startDate).getTime();
      const ended = new Date(dep.endDate).getTime() < now;
      while (placed < target) {
        const size = Math.min(target - placed, 1 + Math.floor(rng() * 4));
        placed += size;
        const children = size >= 3 && rng() < 0.4 ? 1 : 0;
        const adults = size - children;
        const total = adults * dep.adultPrice + children * dep.childPrice;

        let created = start - (8 + rng() * 70) * DAY;
        if (created > now - DAY) created = now - rng() * 10 * DAY;
        created = Math.max(created, now - 195 * DAY);

        let status: BookingStatus;
        if (dep.status === "cancelled") status = "cancelled";
        else if (ended) status = rng() < 0.92 ? "completed" : "cancelled";
        else if (now - created < 6 * DAY && rng() < 0.4) status = "pending";
        else status = rng() < 0.93 ? "confirmed" : rng() < 0.5 ? "cancelled" : "rejected";

        let paymentStatus: PaymentStatus = "unpaid";
        let collected = 0;
        if (status === "completed") {
          paymentStatus = "paid";
          collected = total;
        } else if (status === "confirmed") {
          const r = rng();
          if (r < 0.45) {
            paymentStatus = "partial";
            collected = Math.round((total * (0.3 + rng() * 0.3)) / 50) * 50;
          } else if (r < 0.8) {
            paymentStatus = "paid";
            collected = total;
          }
        }

        const customer = customers[(Math.floor(Math.pow(rng(), 1.25) * customerPool) * 7) % customerPool];
        draft.push({
          id: "",
          acentaId: AGENCY_ID,
          tourId: tour.id,
          departureId: dep.id,
          customerId: customer.id,
          tourName: tour.name,
          customerName: `${customer.firstName} ${customer.lastName}`,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          status,
          participantCount: size,
          adultCount: adults,
          childCount: children,
          adultPriceSnapshot: dep.adultPrice,
          childPriceSnapshot: dep.childPrice,
          totalPrice: total,
          currency: "TRY",
          reference: "",
          source: rng() < 0.72 ? "public_website" : "dashboard",
          notes: rng() < 0.12 ? "Pencere kenarı koltuk talebi var." : null,
          paymentStatus,
          collectedAmount: collected,
          remainingAmount: total - collected,
          departureStartDate: dep.startDate,
          departureEndDate: dep.endDate,
          createdAt: new Date(created).toISOString(),
          updatedAt: new Date(Math.min(now, created + rng() * 4 * DAY)).toISOString(),
        });
      }
    }
  }
  draft.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  draft.forEach((booking, index) => {
    booking.id = `demo-booking-${index + 1}`;
    booking.reference = `TRV-${new Date(booking.createdAt).getFullYear()}-${String(1000 + index)}`;
  });
  const bookings = [...draft].reverse(); // newest first, like the real list

  const history: Record<string, BookingStatusHistoryDTO[]> = {};
  const payments: Record<string, BookingPaymentDTO[]> = {};
  for (const booking of bookings) {
    const created = new Date(booking.createdAt).getTime();
    const steps: BookingStatusHistoryDTO[] = [{ id: `${booking.id}-h0`, bookingId: booking.id, fromStatus: null, toStatus: "pending", note: "Rezervasyon talebi oluşturuldu.", createdAt: booking.createdAt }];
    if (booking.status !== "pending") {
      steps.push({ id: `${booking.id}-h1`, bookingId: booking.id, fromStatus: "pending", toStatus: booking.status === "completed" ? "confirmed" : booking.status, note: booking.status === "rejected" ? "Kontenjan uygun değil." : null, createdAt: new Date(created + 3 * 3_600_000).toISOString() });
    }
    if (booking.status === "completed") {
      steps.push({ id: `${booking.id}-h2`, bookingId: booking.id, fromStatus: "confirmed", toStatus: "completed", note: null, createdAt: booking.departureEndDate ?? booking.updatedAt });
    }
    history[booking.id] = steps;
    const paid: BookingPaymentDTO[] = [];
    if (booking.collectedAmount > 0) {
      const first = booking.paymentStatus === "paid" && booking.collectedAmount > 6000 ? Math.round((booking.collectedAmount * 0.4) / 50) * 50 : booking.collectedAmount;
      paid.push({ id: `${booking.id}-p1`, bookingId: booking.id, type: "payment", amount: first, note: "Havale / EFT", createdAt: new Date(created + 6 * 3_600_000).toISOString() });
      if (first < booking.collectedAmount) {
        paid.push({ id: `${booking.id}-p2`, bookingId: booking.id, type: "payment", amount: booking.collectedAmount - first, note: "Kredi kartı", createdAt: new Date(created + 9 * DAY).toISOString() });
      }
    }
    payments[booking.id] = paid;
  }

  /* ── activities & tasks for the customer pages ───────────────────── */
  const activities: Record<string, CustomerActivityDTO[]> = {};
  for (const customer of customers) {
    const own = bookings.filter((booking) => booking.customerId === customer.id).slice(0, 3);
    const list: CustomerActivityDTO[] = own.map((booking, i) => ({
      id: `${customer.id}-act-b${i}`,
      customerId: customer.id,
      kind: "system",
      type: "booking_created",
      title: `${booking.tourName} için rezervasyon oluşturuldu`,
      description: `Referans: ${booking.reference}`,
      eventAt: booking.createdAt,
      createdByUserId: null,
      createdByName: null,
      createdAt: booking.createdAt,
    }));
    if (own.length > 0 && rng() < 0.6) {
      list.push({ id: `${customer.id}-act-n`, customerId: customer.id, kind: "manual", type: "call", title: "Telefonla bilgilendirildi", description: "Kalkış saati ve buluşma noktası paylaşıldı; müşteri memnun.", eventAt: dayIso(-Math.floor(rng() * 20) - 2), createdByUserId: USER_ID, createdByName: "Deniz Yıldırım", createdAt: dayIso(-3) });
    }
    activities[customer.id] = list.sort((a, b) => new Date(b.eventAt).getTime() - new Date(a.eventAt).getTime());
  }
  const tasks: CustomerTaskDTO[] = [0, 1, 2, 3, 4, 5].map((i) => {
    const customer = customers[i * 3];
    const titles = ["Ödeme hatırlatması gönder", "Kalkış öncesi bilgilendirme araması", "Teklif için geri dönüş yap", "Vize evrakları kontrolü", "Memnuniyet araması", "Grup indirimi görüşmesi"];
    return {
      id: `demo-task-${i + 1}`,
      customerId: customer.id,
      customerName: `${customer.firstName} ${customer.lastName}`,
      title: titles[i],
      description: null,
      dueAt: dayIso(i < 2 ? -1 - i : i - 1, 14),
      priority: i % 3 === 0 ? "high" : "normal",
      status: "pending",
      createdByUserId: USER_ID,
      completedAt: null,
      createdAt: dayIso(-4),
    };
  });

  /* ── campaigns ───────────────────────────────────────────────────── */
  const cards = buildCampaigns(catalog);
  const campaigns: CampaignDTO[] = [];
  const campaignDetails: Record<string, CampaignDetailDTO> = {};
  const extra = [
    { id: "demo-campaign-yaz", name: "Yaz Sonu Fırsatı", status: "expired" as const, effective: "expired" as const, start: -70, end: -12 },
    { id: "demo-campaign-grup", name: "Grup Rezervasyon İndirimi", status: "draft" as const, effective: "draft" as const, start: 10, end: 60 },
  ];
  cards.forEach((card, index) => {
    const used = 14 - index * 4;
    campaigns.push({
      id: card.id,
      name: card.name,
      description: card.description,
      shortPromoText: card.shortPromoText,
      bannerImageUrl: card.bannerImageUrl,
      discountType: card.discountType,
      discountValue: card.discountValue,
      maxDiscountAmount: card.maxDiscountAmount,
      minimumAmount: card.minimumAmount,
      startAt: dayIso(-20 + index * 3),
      endAt: card.endAt,
      usageLimit: index === 1 ? 50 : null,
      perCustomerLimit: 1,
      appliesToAllTours: card.appliesToAllTours,
      requiresCode: card.requiresCode,
      showOnPublicSite: true,
      showOnHomepageBanner: index === 0,
      showDiscountTagOnCards: true,
      priority: 3 - index,
      terms: card.terms,
      status: "active",
      effectiveStatus: "active",
      tourCount: card.appliesToAllTours ? tours.length : card.tours.length,
      usageCount: used,
      attributedBookingCount: used,
      totalDiscountGiven: used * (card.discountType === "fixed" ? card.discountValue : 780),
      createdAt: dayIso(-22),
      updatedAt: dayIso(-2),
    });
  });
  extra.forEach((item, index) => {
    campaigns.push({
      id: item.id,
      name: item.name,
      description: index === 0 ? "Eylül sonuna kadar seçili turlarda geçerli yaz sonu indirimi." : "10 ve üzeri kişilik gruplara özel indirim.",
      shortPromoText: index === 0 ? "Yaz sonu %12 indirim" : "Gruplara özel indirim",
      bannerImageUrl: index === 0 ? I.kaputas : I.gulets,
      discountType: "percentage",
      discountValue: index === 0 ? 12 : 8,
      maxDiscountAmount: null,
      minimumAmount: null,
      startAt: dayIso(item.start),
      endAt: dayIso(item.end, 23),
      usageLimit: null,
      perCustomerLimit: null,
      appliesToAllTours: true,
      requiresCode: false,
      showOnPublicSite: true,
      showOnHomepageBanner: false,
      showDiscountTagOnCards: true,
      priority: 1,
      terms: null,
      status: item.status === "expired" ? "active" : item.status,
      effectiveStatus: item.effective,
      tourCount: tours.length,
      usageCount: index === 0 ? 23 : 0,
      attributedBookingCount: index === 0 ? 23 : 0,
      totalDiscountGiven: index === 0 ? 23 * 1120 : 0,
      createdAt: dayIso(-80 + index * 70),
      updatedAt: dayIso(-15 + index * 10),
    });
  });
  for (const campaign of campaigns) {
    const card = cards.find((c) => c.id === campaign.id);
    const { tourCount: _tourCount, ...rest } = campaign;
    void _tourCount;
    campaignDetails[campaign.id] = {
      ...rest,
      tourIds: card ? card.tours.map((t) => t.id) : [],
      tours: card ? card.tours : [],
      codes: (card?.publicCodes ?? []).map((code, i) => ({ id: `${campaign.id}-code-${i}`, campaignId: campaign.id, code, isActive: true, startAt: null, endAt: null, usageLimit: null, perCustomerLimit: 1, createdAt: dayIso(-20) })),
      usageHistory: bookings.slice(index(campaign.id), index(campaign.id) + Math.min(campaign.usageCount, 6)).map((booking, i) => ({
        id: `${campaign.id}-use-${i}`,
        bookingReference: booking.reference,
        bookingStatus: booking.status,
        amountBeforeDiscount: booking.totalPrice + 750,
        discountAmount: 750,
        amountAfterDiscount: booking.totalPrice,
        status: "applied" as const,
        usedAt: booking.createdAt,
        reversedAt: null,
      })),
    };
  }
  function index(id: string): number {
    return [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 40;
  }

  /* ── reviews ─────────────────────────────────────────────────────── */
  const reviews: AgencyTourReviewDTO[] = [];
  for (const tour of tours) {
    for (const item of getDemoReviewsPage(tour.slug).items) {
      reviews.push({
        id: item.id,
        tourId: tour.id,
        tourName: tour.name,
        tourSlug: tour.slug,
        customerName: item.authorName,
        customerEmail: `${trSlug(item.authorName.split(" ")[0])}@example.com`,
        rating: item.rating,
        title: item.title,
        comment: item.comment,
        status: item.rating <= 3 && reviews.length % 5 === 0 ? "hidden" : "published",
        verifiedBooking: item.verifiedBooking,
        agencyReply: item.agencyReply,
        agencyRepliedAt: item.agencyRepliedAt,
        createdAt: item.createdAt,
      });
    }
  }
  reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  /* ── notifications ───────────────────────────────────────────────── */
  const notifications: NotificationDTO[] = bookings
    .filter((booking) => booking.status === "pending")
    .slice(0, 4)
    .map((booking, i) => ({
      id: `demo-note-b${i}`,
      type: "booking_request" as const,
      title: "Yeni rezervasyon talebi",
      message: `${booking.customerName}, ${booking.tourName} için ${booking.participantCount} kişilik talep oluşturdu.`,
      link: `/dashboard/bookings/${booking.id}`,
      isRead: i > 1,
      createdAt: booking.createdAt,
    }));
  const fullDeparture = agencyDepartures.find((dep) => dep.bucket === "near_full" || dep.bucket === "full");
  if (fullDeparture) {
    notifications.push({ id: "demo-note-full", type: "departure_full", title: "Kalkış neredeyse doldu", message: `${fullDeparture.tourName} kalkışında yalnızca ${fullDeparture.remainingCapacity} kişilik yer kaldı.`, link: "/dashboard/calendar", isRead: true, createdAt: dayIso(-3, 15) });
  }
  if (reviews[0]) {
    notifications.push({ id: "demo-note-review", type: "new_review", title: "Yeni değerlendirme", message: `${reviews[0].customerName}, ${reviews[0].tourName} turuna ${reviews[0].rating} yıldız verdi.`, link: "/dashboard/reviews", isRead: true, createdAt: dayIso(-4, 12) });
  }

  /* ── blog ────────────────────────────────────────────────────────── */
  const posts = buildPosts(catalog);
  const scheduled: BlogPostDTO = { ...posts[0], id: "demo-post-scheduled", title: "Sonbahar Rotaları: Kapadokya'da Renkli Günler", slug: "sonbahar-rotalari-kapadokya", status: "scheduled", publishedAt: dayIso(6, 9) };
  const drafted: BlogPostDTO = { ...posts[1], id: "demo-post-draft", title: "Kış Turlarına Hazırlık Rehberi", slug: "kis-turlarina-hazirlik-rehberi", status: "draft", publishedAt: null, excerpt: "Taslak: kışlık rota önerileri ve ekipman listesi." };
  const allPosts = [...posts, scheduled, drafted];

  const assets: AssetDTO[] = [I.balloons, I.goreme, I.pamukkale, I.kaputas, I.sumela, I.hagiaSophia, I.fethiyeBay, I.ayder].map((url, i) => ({
    id: `demo-asset-${i + 1}`,
    url,
    altText: ["Kapadokya balonlar", "Göreme vadisi", "Pamukkale", "Kaputaş", "Sümela", "Ayasofya", "Fethiye körfezi", "Ayder"][i],
    fileName: `gorsel-${i + 1}.jpg`,
    sizeBytes: [2_400_000, 1_850_000, 3_100_000, 1_200_000, 2_750_000, 980_000, 2_050_000, 1_600_000][i],
    usageCount: i % 3,
    createdAt: dayIso(-120 + i * 9),
  }));

  return {
    agency,
    user,
    members,
    packages: buildPackages(),
    tours,
    departuresByTour,
    agencyDepartures,
    categories,
    customers,
    bookings,
    history,
    payments,
    activities,
    tasks,
    campaigns,
    campaignDetails,
    reviews,
    notifications,
    posts: allPosts,
    assets,
    storageUsedBytes: 1_940_000_000,
  };
}

