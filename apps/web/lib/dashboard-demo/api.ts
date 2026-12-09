import type {
  BillingOverviewDTO,
  BookingStatus,
  ConversionFunnelDTO,
  CustomerListItemDTO,
  CustomerSegment,
  DomainSearchDTO,
  PackageDTO,
  StorageStatusDTO,
  TeamOverviewDTO,
  WebsiteStudioOverviewDTO,
} from "@turventa/shared";
import { BUILTIN_CONFIG, buildBaseTheme, buildNavItems, buildPages, buildSections, buildBlogCategories, buildBlogTags, dayIso } from "@/lib/demo/engine";
import { getCatalog } from "@/lib/demo/catalogs";
import type { BookingListItem, CustomerWithBookings } from "@/lib/types";
import { DEMO_WRITE_EVENT } from "./state";
import { getWorld, setDemoPackages, type DemoWorld } from "./world";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const PACKAGES_KEY = "tv_dashboard_demo_packages";
let preparing: Promise<void> | null = null;

/** Fetches the real, current plans once per tab (they are public data) before the first
 * demo answer is built. Falls back to the built-in defaults when the API is unreachable. */
export function prepareDemo(): Promise<void> {
  if (!preparing) {
    preparing = (async () => {
      try {
        const cachedList = window.sessionStorage.getItem(PACKAGES_KEY);
        if (cachedList) {
          setDemoPackages(JSON.parse(cachedList));
          return;
        }
      } catch {
        // storage unavailable: just fetch
      }
      try {
        const response = await fetch(`${API_URL}/public/packages`, { cache: "no-store" });
        const payload = (await response.json()) as { success: boolean; data: PackageDTO[] };
        if (payload.success) {
          setDemoPackages(payload.data);
          try {
            window.sessionStorage.setItem(PACKAGES_KEY, JSON.stringify(payload.data));
          } catch {
            // fine: refetched next time
          }
        }
      } catch {
        // API down: defaults
      }
    })();
  }
  return preparing;
}

/** Answers the dashboard's API calls from lib/dashboard-demo/world.ts. Reads
 * honour the filters the real screens send (search, status, page, period…), so
 * the demo behaves like the product; changes are acknowledged but never kept. */

const DAY = 86_400_000;
const ACTIVE = (status: BookingStatus) => status !== "cancelled" && status !== "rejected";

export class DemoNotFoundError extends Error {
  readonly status = 404;
}

function page<T>(items: T[], params: URLSearchParams, defaultSize = 20) {
  const pageNumber = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Math.min(500, Math.max(1, Number(params.get("pageSize")) || defaultSize));
  return { items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), total: items.length, page: pageNumber, pageSize };
}

function matches(text: string, query: string | null): boolean {
  if (!query) return true;
  return text.toLocaleLowerCase("tr").includes(query.trim().toLocaleLowerCase("tr"));
}

/* ── customers ─────────────────────────────────────────────────────── */

function customerStats(world: DemoWorld, customerId: string) {
  const own = world.bookings.filter((booking) => booking.customerId === customerId);
  const active = own.filter((booking) => ACTIVE(booking.status));
  return {
    bookingCount: own.length,
    activeBookingCount: active.filter((booking) => booking.status === "pending" || booking.status === "confirmed").length,
    lastBookingAt: own[0]?.createdAt ?? null,
    totalSpent: active.reduce((sum, booking) => sum + booking.collectedAmount, 0),
  };
}

function segmentOf(world: DemoWorld, customerId: string): CustomerSegment[] {
  const own = world.bookings.filter((booking) => booking.customerId === customerId);
  const active = own.filter((booking) => ACTIVE(booking.status));
  const segments: CustomerSegment[] = ["all"];
  if (own.length === 0) segments.push("never_booked");
  else segments.push("has_booked");
  if (active.length >= 2) segments.push("repeat");
  const last = own[0] ? new Date(own[0].createdAt).getTime() : 0;
  if (own.length > 0 && Date.now() - last <= 45 * DAY) segments.push("recent");
  if (own.length > 0 && Date.now() - last > 120 * DAY) segments.push("dormant");
  return segments;
}

function customerListItem(world: DemoWorld, customerId: string): CustomerListItemDTO {
  const customer = world.customers.find((item) => item.id === customerId)!;
  const pending = world.tasks.find((task) => task.customerId === customerId);
  return { customer, stats: customerStats(world, customerId), nextFollowUpAt: pending?.dueAt ?? null };
}

/* ── reports ───────────────────────────────────────────────────────── */

function rangeOf(params: URLSearchParams): { from: number; to: number } {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const period = params.get("period") ?? "last30";
  const today = startOfDay(now);
  switch (period) {
    case "today":
      return { from: today, to: now.getTime() };
    case "last7":
      return { from: today - 6 * DAY, to: now.getTime() };
    case "this_month":
      return { from: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), to: now.getTime() };
    case "last_month":
      return { from: new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), to: new Date(now.getFullYear(), now.getMonth(), 1).getTime() - 1 };
    case "this_year":
      return { from: new Date(now.getFullYear(), 0, 1).getTime(), to: now.getTime() };
    case "custom": {
      const from = new Date(params.get("from") ?? "").getTime();
      const to = new Date(params.get("to") ?? "").getTime();
      return { from: Number.isNaN(from) ? today - 29 * DAY : from, to: Number.isNaN(to) ? now.getTime() : to + DAY - 1 };
    }
    default:
      return { from: today - 29 * DAY, to: now.getTime() };
  }
}

function inRange(world: DemoWorld, params: URLSearchParams) {
  const { from, to } = rangeOf(params);
  return world.bookings.filter((booking) => {
    const created = new Date(booking.createdAt).getTime();
    return created >= from && created <= to;
  });
}

function reports(world: DemoWorld, name: string, params: URLSearchParams): unknown {
  const list = inRange(world, params);
  const active = list.filter((booking) => ACTIVE(booking.status));
  const sum = (items: BookingListItem[], pick: (b: BookingListItem) => number) => items.reduce((total, item) => total + pick(item), 0);

  switch (name) {
    case "summary": {
      const realized = sum(active, (b) => b.totalPrice);
      const range = rangeOf(params);
      const newCustomers = world.customers.filter((c) => {
        const created = new Date(c.createdAt).getTime();
        return created >= range.from && created <= range.to;
      }).length;
      const perCustomer = new Map<string, number>();
      for (const booking of active) perCustomer.set(booking.customerId, (perCustomer.get(booking.customerId) ?? 0) + 1);
      return {
        byCurrency: [
          {
            currency: "TRY",
            createdCount: list.length,
            confirmedCount: list.filter((b) => b.status === "confirmed" || b.status === "completed").length,
            cancelledCount: list.filter((b) => b.status === "cancelled").length,
            rejectedCount: list.filter((b) => b.status === "rejected").length,
            totalRequestedAmount: sum(list, (b) => b.totalPrice),
            realizedSalesAmount: realized,
            collectedAmount: sum(list, (b) => b.collectedAmount),
            avgBookingValue: list.length ? realized / list.length : 0,
          },
        ],
        totalPassengers: sum(active, (b) => b.participantCount),
        newCustomerCount: newCustomers,
        repeatCustomerCount: [...perCustomer.values()].filter((count) => count >= 2).length,
        definitions: {
          totalRequestedAmount: "Dönem içinde oluşturulan tüm rezervasyonların toplam tutarı (iptal/red dahil).",
          realizedSalesAmount: "İptal veya red edilmemiş rezervasyonların toplam tutarı. Bu bir tahsilat tutarı değildir.",
          collectedAmount: "Rezervasyonlara karşılık acentenin elle kaydettiği gerçek tahsilat tutarı.",
          avgBookingValue: "Gerçekleşen satış tutarının, dönemde oluşturulan rezervasyon sayısına bölünmesiyle hesaplanır.",
          totalPassengers: "İptal veya red edilmemiş rezervasyonlardaki toplam yolcu (yetişkin + çocuk) sayısı.",
          repeatCustomerCount: "Bu dönemde rezervasyon yapan ve en az 2 geçerli rezervasyonu bulunan tekil müşteri sayısı.",
        },
      };
    }
    case "timeseries": {
      const range = rangeOf(params);
      const spanDays = (range.to - range.from) / DAY;
      const granularity = spanDays > 62 ? "month" : "day";
      const key = (time: number) => {
        const d = new Date(time);
        const month = String(d.getMonth() + 1).padStart(2, "0");
        return granularity === "month" ? `${d.getFullYear()}-${month}` : `${d.getFullYear()}-${month}-${String(d.getDate()).padStart(2, "0")}`;
      };
      const buckets = new Map<string, { bookingCount: number; salesAmount: number; passengerCount: number }>();
      if (granularity === "day") {
        for (let t = range.from; t <= range.to; t += DAY) buckets.set(key(t), { bookingCount: 0, salesAmount: 0, passengerCount: 0 });
      } else {
        const cursor = new Date(range.from);
        cursor.setDate(1);
        while (cursor.getTime() <= range.to) {
          buckets.set(key(cursor.getTime()), { bookingCount: 0, salesAmount: 0, passengerCount: 0 });
          cursor.setMonth(cursor.getMonth() + 1);
        }
      }
      for (const booking of active) {
        const bucket = buckets.get(key(new Date(booking.createdAt).getTime()));
        if (!bucket) continue;
        bucket.bookingCount += 1;
        bucket.salesAmount += booking.totalPrice;
        bucket.passengerCount += booking.participantCount;
      }
      const statusDistribution = { pending: 0, confirmed: 0, rejected: 0, cancelled: 0, completed: 0 } as Record<BookingStatus, number>;
      for (const booking of list) statusDistribution[booking.status] += 1;
      return { granularity, currency: "TRY", points: [...buckets.entries()].map(([bucket, values]) => ({ bucket, ...values })), statusDistribution };
    }
    case "tours": {
      const rows = world.tours
        .map((tour) => {
          const own = list.filter((b) => b.tourId === tour.id);
          const ownActive = own.filter((b) => ACTIVE(b.status));
          const deps = (world.departuresByTour[tour.id] ?? []).filter((d) => d.status !== "cancelled");
          const capacity = deps.reduce((total, d) => total + d.capacity, 0);
          const booked = deps.reduce((total, d) => total + d.bookedCount, 0);
          const salesAmount = sum(ownActive, (b) => b.totalPrice);
          return {
            tourId: tour.id,
            tourName: tour.name,
            currency: "TRY",
            bookingCount: ownActive.length,
            passengerCount: sum(ownActive, (b) => b.participantCount),
            salesAmount,
            cancelledCount: own.length - ownActive.length,
            avgBookingValue: ownActive.length ? salesAmount / ownActive.length : 0,
            occupancyRate: capacity ? Math.round((booked / capacity) * 100) : null,
          };
        })
        .filter((row) => matches(row.tourName, params.get("search")));
      const sort = params.get("sort") ?? "sales";
      rows.sort((a, b) => (sort === "bookings" ? b.bookingCount - a.bookingCount : sort === "passengers" ? b.passengerCount - a.passengerCount : b.salesAmount - a.salesAmount));
      return { items: rows, total: rows.length };
    }
    case "customers": {
      const metric = params.get("metric") ?? "top_spenders";
      if (metric === "new") {
        const range = rangeOf(params);
        return world.customers
          .filter((c) => new Date(c.createdAt).getTime() >= range.from && new Date(c.createdAt).getTime() <= range.to)
          .slice(0, 10)
          .map((c) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email, createdAt: c.createdAt }));
      }
      const perCustomer = new Map<string, { count: number; spent: number }>();
      for (const booking of active) {
        const entry = perCustomer.get(booking.customerId) ?? { count: 0, spent: 0 };
        entry.count += 1;
        entry.spent += booking.totalPrice;
        perCustomer.set(booking.customerId, entry);
      }
      let rows = [...perCustomer.entries()].map(([customerId, entry]) => {
        const customer = world.customers.find((c) => c.id === customerId)!;
        return { customerId, firstName: customer.firstName, lastName: customer.lastName, email: customer.email, bookingCount: entry.count, spentInRange: entry.spent };
      });
      if (metric === "repeat") rows = rows.filter((row) => row.bookingCount >= 2);
      rows.sort((a, b) => (metric === "most_bookings" || metric === "repeat" ? b.bookingCount - a.bookingCount || b.spentInRange - a.spentInRange : b.spentInRange - a.spentInRange));
      return rows.slice(0, 10);
    }
    case "sources": {
      return (["public_website", "dashboard"] as const).map((source) => {
        const own = active.filter((b) => b.source === source);
        return { source, bookingCount: own.length, passengerCount: sum(own, (b) => b.participantCount), salesAmount: sum(own, (b) => b.totalPrice) };
      });
    }
    case "funnel": {
      const successes = list.filter((b) => b.source === "public_website").length;
      const counts = [Math.round(successes * 38), Math.round(successes * 14), Math.round(successes * 3.2), Math.round(successes * 1.7), successes];
      const labels: [string, string][] = [["page_view", "Site Ziyaretleri"], ["tour_view", "Tur Detay Görüntülemeleri"], ["booking_form_start", "Rezervasyon Formuna Başlayanlar"], ["booking_submit", "Rezervasyon Gönderimini Başlatanlar"], ["booking_success", "Başarıyla Oluşturulan Rezervasyonlar"]];
      const funnel: ConversionFunnelDTO = {
        windowDescription: "Seçilen dönemdeki oturumlar; her aşama bir öncekinden gelen ziyaretçileri sayar.",
        stages: labels.map(([type, label], i) => ({
          type,
          label,
          eventCount: Math.round(counts[i] * 1.25),
          sessionCount: counts[i],
          conversionFromPrevious: i === 0 ? null : counts[i - 1] ? Math.round((counts[i] / counts[i - 1]) * 1000) / 10 : null,
          dropOffFromPrevious: i === 0 ? null : counts[i - 1] ? Math.round((1 - counts[i] / counts[i - 1]) * 1000) / 10 : null,
        })),
      };
      return funnel;
    }
    case "campaign-performance":
      return world.campaigns
        .filter((c) => c.status === "active" || c.usageCount > 0)
        .map((c, i) => ({
          campaignId: c.id,
          campaignName: c.name,
          views: 1800 - i * 420,
          clicks: 260 - i * 60,
          viewToClickRate: Math.round(((260 - i * 60) / (1800 - i * 420)) * 1000) / 10,
          sessionsReachingTourView: 190 - i * 40,
          attributedBookings: c.attributedBookingCount,
          attributedSalesAmount: c.attributedBookingCount * 9800,
          discountCodeUsageCount: c.usageCount,
          totalDiscountGiven: c.totalDiscountGiven,
        }));
    case "tour-conversion":
      return world.tours
        .filter((t) => t.status === "published")
        .map((tour, i) => {
          const views = 900 - i * 90;
          const successes = list.filter((b) => b.tourId === tour.id && b.source === "public_website").length;
          return { tourId: tour.id, tourName: tour.name, views, formStarts: Math.round(views * 0.12), submits: Math.round(views * 0.05), successes, conversionRate: views ? Math.round((successes / views) * 1000) / 10 : null };
        });
    case "utm-sources": {
      const base = list.filter((b) => b.source === "public_website").length;
      return [
        ["instagram", 0.34],
        ["google", 0.27],
        ["whatsapp", 0.16],
        ["facebook", 0.1],
        ["e-bülten", 0.08],
      ].map(([source, share]) => {
        const successful = Math.round(base * (share as number));
        const visits = successful * 24;
        return { source: String(source), visits, tourViews: Math.round(visits * 0.42), bookingStarts: Math.round(visits * 0.05), successfulBookings: successful, conversionRate: visits ? Math.round((successful / visits) * 1000) / 10 : null };
      });
    }
    default:
      throw new DemoNotFoundError("Bu rapor demoda yok.");
  }
}

/* ── billing, website studio ───────────────────────────────────────── */

/** The agency in the demo is on the top plan, so nothing shows as locked. */
function currentPackage(world: DemoWorld): PackageDTO {
  return world.packages[world.packages.length - 1];
}

function blockedReason(world: DemoWorld, pkg: PackageDTO): string | null {
  if (pkg.maxTours !== null && world.tours.length > pkg.maxTours) return `${world.tours.length} turunuz var; ${pkg.name} planı en fazla ${pkg.maxTours} tura izin verir.`;
  if (pkg.maxUsers !== null && world.members.length > pkg.maxUsers) return `${world.members.length} kullanıcınız var; ${pkg.name} planı en fazla ${pkg.maxUsers} kullanıcıya izin verir.`;
  if (pkg.maxCampaigns !== null && world.campaigns.length > pkg.maxCampaigns) return `${world.campaigns.length} kampanyanız var; ${pkg.name} planı en fazla ${pkg.maxCampaigns} kampanyaya izin verir.`;
  return null;
}

function storageStatus(world: DemoWorld): StorageStatusDTO {
  const plan = currentPackage(world);
  return { usedBytes: world.storageUsedBytes, limitBytes: plan.maxStorageMb === null ? null : plan.maxStorageMb * 1024 * 1024, source: "plan", planLimitMb: plan.maxStorageMb, overrideMb: null };
}

function billing(world: DemoWorld): BillingOverviewDTO {
  const enterprise = currentPackage(world);
  const end = new Date(Date.now() + 23 * DAY);
  const start = new Date(end.getTime() - 30 * DAY);
  return {
    subscription: {
      status: "active",
      trialEndsAt: null,
      currentPeriodStart: start.toISOString(),
      currentPeriodEnd: end.toISOString(),
      daysRemaining: 23,
      totalDays: 30,
      offer: null,
    },
    currentPackage: enterprise,
    usage: { tourCount: world.tours.length, userCount: world.members.length, campaignCount: world.campaigns.length, blogPostCount: world.posts.length, storageBytes: world.storageUsedBytes },
    storage: storageStatus(world),
    plans: world.packages.map((pkg) => ({
      package: pkg,
      price: pkg.monthlyPrice,
      listPrice: pkg.monthlyPrice,
      relation: pkg.id === enterprise.id ? ("current" as const) : ("downgrade" as const),
      blockedReason: pkg.id === enterprise.id ? null : blockedReason(world, pkg),
    })),
    nextPackage: null,
    isTopPlan: true,
  };
}

function studio(): WebsiteStudioOverviewDTO {
  return {
    settings: {
      status: "published",
      theme: buildBaseTheme(BUILTIN_CONFIG),
      hasUnpublishedChanges: false,
      lastSavedAt: dayIso(-2, 16),
      publishedAt: dayIso(-2, 16),
      updatedAt: dayIso(-2, 16),
    },
    sectionCount: buildSections(BUILTIN_CONFIG).length,
    missingRequirements: [],
  };
}

/* ── routing ───────────────────────────────────────────────────────── */

function read(path: string): unknown {
  const world = getWorld();
  const url = new URL(path, "http://demo.local");
  const p = url.pathname;
  const q = url.searchParams;
  let m: RegExpMatchArray | null;

  if (p === "/auth/me") {
    return { user: world.user, agency: world.agency, onboarding: { step: 5, completed: true }, readOnly: false, planFeatures: currentPackage(world).features };
  }
  if (p === "/billing") return billing(world);
  if (p === "/uploads/usage") return storageStatus(world);
  if (p === "/notifications") return { items: world.notifications, unreadCount: world.notifications.filter((n) => !n.isRead).length };
  if (p === "/team") {
    const plan = currentPackage(world);
    const overview: TeamOverviewDTO = { members: world.members, limit: plan.maxUsers, activeCount: world.members.length, packageName: plan.name };
    return overview;
  }

  // tours
  if (p === "/tours") return world.tours;
  if (p === "/tours/departures") return world.agencyDepartures;
  if ((m = p.match(/^\/tours\/([^/]+)\/departures$/))) return world.departuresByTour[m[1]] ?? [];
  if ((m = p.match(/^\/tours\/([^/]+)$/))) {
    const tour = world.tours.find((t) => t.id === m![1]);
    if (tour) return tour;
  }
  if (p === "/tour-categories") return world.categories;

  // customers
  if (p === "/customers/segments") {
    const counts: Record<CustomerSegment, number> = { all: 0, never_booked: 0, has_booked: 0, repeat: 0, recent: 0, dormant: 0 };
    for (const customer of world.customers) for (const segment of segmentOf(world, customer.id)) counts[segment] += 1;
    return counts;
  }
  if (p === "/customers/check-duplicate") return [];
  if (p === "/customers") {
    const segment = (q.get("segment") ?? "all") as CustomerSegment;
    const items = world.customers
      .filter((c) => segmentOf(world, c.id).includes(segment) && matches(`${c.firstName} ${c.lastName} ${c.email} ${c.phone ?? ""}`, q.get("search")))
      .map((c) => customerListItem(world, c.id));
    return page(items, q);
  }
  if ((m = p.match(/^\/customers\/([^/]+)\/activities$/))) return world.activities[m[1]] ?? [];
  if ((m = p.match(/^\/customers\/([^/]+)$/))) {
    const customer = world.customers.find((c) => c.id === m![1]);
    if (customer) {
      const detail: CustomerWithBookings = {
        customer,
        bookings: world.bookings.filter((b) => b.customerId === customer.id),
        stats: customerStats(world, customer.id),
        nextFollowUpAt: world.tasks.find((t) => t.customerId === customer.id)?.dueAt ?? null,
      };
      return detail;
    }
  }
  if (p === "/customer-tasks") {
    const customerId = q.get("customerId");
    return { items: world.tasks.filter((t) => !customerId || t.customerId === customerId), total: world.tasks.length };
  }

  // bookings
  if (p === "/bookings") {
    const search = q.get("search");
    const status = q.get("status");
    const dateFrom = q.get("dateFrom") ? new Date(q.get("dateFrom")!).getTime() : null;
    const dateTo = q.get("dateTo") ? new Date(q.get("dateTo")!).getTime() + DAY : null;
    const departureId = q.get("departureId");
    const items = world.bookings.filter((b) => {
      const created = new Date(b.createdAt).getTime();
      return (
        (!status || b.status === status) &&
        (!departureId || b.departureId === departureId) &&
        (dateFrom === null || created >= dateFrom) &&
        (dateTo === null || created <= dateTo) &&
        matches(`${b.reference} ${b.customerName} ${b.tourName} ${b.customerEmail ?? ""}`, search)
      );
    });
    return page(items, q, 20);
  }
  if ((m = p.match(/^\/bookings\/([^/]+)$/))) {
    const booking = world.bookings.find((b) => b.id === m![1]);
    if (booking) {
      const tour = world.tours.find((t) => t.id === booking.tourId) ?? null;
      const dep = (world.departuresByTour[booking.tourId] ?? []).find((d) => d.id === booking.departureId);
      return {
        booking: {
          ...booking,
          tour,
          customer: world.customers.find((c) => c.id === booking.customerId) ?? null,
          departure: dep ? { id: dep.id, startDate: dep.startDate, endDate: dep.endDate, adultPrice: dep.adultPrice, childPrice: dep.childPrice, status: dep.status === "cancelled" ? "inactive" : dep.status } : null,
        },
        statusHistory: world.history[booking.id] ?? [],
        payments: world.payments[booking.id] ?? [],
      };
    }
  }

  // campaigns
  if (p === "/campaigns") return world.campaigns;
  if ((m = p.match(/^\/campaigns\/([^/]+)\/performance$/))) {
    const c = world.campaigns.find((x) => x.id === m![1]);
    if (c) return { campaignId: c.id, views: 1800, clicks: 262, viewToClickRate: 14.6, sessionsReachingTourView: 190, attributedBookings: c.attributedBookingCount, attributedSalesAmount: c.attributedBookingCount * 9800, discountCodeUsageCount: c.usageCount, totalDiscountGiven: c.totalDiscountGiven };
  }
  if ((m = p.match(/^\/campaigns\/([^/]+)$/)) && world.campaignDetails[m[1]]) return world.campaignDetails[m[1]];

  // reviews
  if (p === "/reviews") {
    const status = q.get("status");
    const rating = q.get("rating");
    const tourId = q.get("tourId");
    const filtered = world.reviews.filter((r) => (!status || r.status === status) && (!rating || r.rating === Number(rating)) && (!tourId || r.tourId === tourId));
    const published = world.reviews.filter((r) => r.status === "published");
    return {
      ...page(filtered, q),
      stats: {
        published: published.length,
        hidden: world.reviews.length - published.length,
        average: published.length ? Math.round((published.reduce((s, r) => s + r.rating, 0) / published.length) * 10) / 10 : null,
      },
    };
  }

  // website studio
  if (p === "/website/overview") return studio();
  if (p === "/website/sections") return buildSections(BUILTIN_CONFIG);
  if (p === "/website/nav-items") return buildNavItems();
  if (p === "/website/pages") {
    const pages = buildPages(BUILTIN_CONFIG);
    return [pages.home, { pageType: "tours", seoTitle: "Turlar — Anadolu Rota Seyahat", seoDescription: "Küçük gruplarla Anadolu ve deniz turları." }, { pageType: "about", seoTitle: null, seoDescription: null }, { pageType: "contact", seoTitle: null, seoDescription: null }];
  }
  if (p === "/website/assets") return world.assets;

  // blog
  const catalog = getCatalog("karma");
  if (p === "/blog/categories") return buildBlogCategories(catalog);
  if (p === "/blog/tags") return buildBlogTags(catalog);
  if (p === "/blog/posts") {
    const status = q.get("status");
    const filtered = world.posts.filter((post) => (!status || post.status === status) && matches(`${post.title} ${post.excerpt ?? ""}`, q.get("search")));
    return page(
      filtered.map(({ body: _body, seoTitle: _seoTitle, seoDescription: _seoDescription, createdAt: _createdAt, ...summary }) => {
        void [_body, _seoTitle, _seoDescription, _createdAt];
        return summary;
      }),
      q,
      10
    );
  }
  if ((m = p.match(/^\/blog\/posts\/([^/]+)$/))) {
    const post = world.posts.find((item) => item.id === m![1]);
    if (post) return post;
  }

  // domains
  if (p === "/domains/search") {
    const raw = (q.get("name") ?? q.get("q") ?? "").trim();
    const name = raw ? raw.toLocaleLowerCase("tr").replace(/[^a-z0-9-]/g, "") : "anadolurota";
    const result: DomainSearchDTO = {
      name,
      usedAgencyName: !raw,
      results: [
        { domain: `${name}.com`, tld: ".com", status: "taken" },
        { domain: `${name}.net`, tld: ".net", status: "available" },
        { domain: `${name}.org`, tld: ".org", status: "available" },
      ],
    };
    return result;
  }

  if ((m = p.match(/^\/reports\/([a-z-]+)$/))) return reports(world, m[1], q);

  throw new DemoNotFoundError("Bu veri demoda yer almıyor.");
}

/** A change the visitor tried to make: answered like a success, kept nowhere. */
function write(path: string, method: string, body: unknown): unknown {
  const world = getWorld();
  const p = new URL(path, "http://demo.local").pathname;
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  let m: RegExpMatchArray | null;

  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(DEMO_WRITE_EVENT));

  if (p === "/billing/change-plan" || p === "/billing/apply-offer") return billing(world);
  if (p === "/auth/me/password") return { token: "demo-dashboard-token" };
  if (p === "/auth/me") return { user: { ...world.user, ...input } };
  if (p === "/agencies/me") return { agency: { ...world.agency, ...input } };
  if (p === "/website/publish") return { status: "published", publishedAt: new Date().toISOString() };
  if (p === "/website/theme" || p === "/website/theme/design-direction") return { ...buildBaseTheme(BUILTIN_CONFIG), ...input };
  if (method === "DELETE") return {};

  if (p === "/tours") return world.tours[0];
  if ((m = p.match(/^\/tours\/([^/]+)$/))) return { ...(world.tours.find((t) => t.id === m![1]) ?? world.tours[0]), ...input };
  if ((m = p.match(/^\/tours\/([^/]+)\/departures/))) return (world.departuresByTour[m[1]] ?? [])[0] ?? {};
  if (p === "/customers") return world.customers[0];
  if ((m = p.match(/^\/customers\/([^/]+)\/activities/))) {
    return { id: `demo-activity-${Date.now()}`, customerId: m[1], kind: "manual", type: input.type ?? "note", title: input.title ?? "Not", description: input.description ?? null, eventAt: input.eventAt ?? new Date().toISOString(), createdByUserId: world.user.id, createdByName: "Deniz Yıldırım", createdAt: new Date().toISOString() };
  }
  if (p === "/customer-tasks") return { ...world.tasks[0], ...input, id: `demo-task-${Date.now()}`, status: "pending" };
  if ((m = p.match(/^\/customer-tasks\/([^/]+)\/(complete|cancel)$/))) return { ...(world.tasks.find((t) => t.id === m![1]) ?? world.tasks[0]), status: m[2] === "complete" ? "completed" : "cancelled" };
  if (p === "/bookings") return world.bookings[0];
  if ((m = p.match(/^\/bookings\/([^/]+)/))) return read(`/bookings/${m[1]}`);
  if (p === "/campaigns") return world.campaigns[0];
  if ((m = p.match(/^\/campaigns\/([^/]+)$/))) return { ...(world.campaigns.find((c) => c.id === m![1]) ?? world.campaigns[0]), ...input };
  if (p === "/blog/posts") return world.posts[0];
  if ((m = p.match(/^\/blog\/posts\/([^/]+)/))) return world.posts.find((post) => post.id === m![1]) ?? world.posts[0];
  if (p === "/website/sections" || p === "/website/nav-items") return { ...(p === "/website/sections" ? buildSections(BUILTIN_CONFIG)[0] : buildNavItems()[0]), ...input };
  if (p === "/website/sections/reorder") return buildSections(BUILTIN_CONFIG);
  if (p === "/website/nav-items/reorder") return buildNavItems();
  if (p.startsWith("/website/")) return { ...input };
  if (p === "/tour-categories" || p.startsWith("/tour-categories/")) return { ...world.categories[0], ...input };
  if (p === "/team" || p.startsWith("/team/")) return { ...world.members[1], ...input };
  return { ...input };
}

export function demoRequest(path: string, method: string, body: unknown): unknown {
  return method === "GET" ? read(path) : write(path, method, body);
}
