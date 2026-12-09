"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  ExternalLink,
  Map,
  Plus,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PlanSpotlight } from "@/components/billing/upgrade-nudges";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { RecentBookingsTable } from "@/components/dashboard/recent-bookings";
import { TourPerformanceList } from "@/components/dashboard/tour-performance";
import { apiClient } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { buildSalesSeries, buildTourPerformance } from "@/lib/aggregate";
import { formatCurrency, formatDate } from "@/lib/utils";
import { STATUS_LABELS_TR } from "@/lib/booking-transitions";
import type {
  CustomerDTO,
  PaginatedCustomersDTO,
  TourDTO,
  WebsiteStudioOverviewDTO,
} from "@turventa/shared";
import type {
  BookingListItem,
  PaginatedBookings,
  RecentBooking,
} from "@/lib/types";

export default function DashboardPage() {
  const { token, agency, can, isOwner, user } = useAuthContext();
  // What this user may see — every request below is skipped (and every block
  // hidden) for areas they have no permission for, so a limited staff user
  // gets a clean overview instead of failed requests.
  const canTours = can("tours.view");
  const canBookings = can("bookings.view");
  const canCustomers = can("customers.view");
  const canWebsite = can("website.manage");
  const canSettings = can("settings.manage");
  const [tours, setTours] = useState<TourDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [websiteOverview, setWebsiteOverview] =
    useState<WebsiteStudioOverviewDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      canTours
        ? apiClient.get<TourDTO[]>("/tours", token)
        : Promise.resolve<TourDTO[]>([]),
      canCustomers
        ? apiClient.get<PaginatedCustomersDTO>("/customers?pageSize=500", token)
        : Promise.resolve<PaginatedCustomersDTO | null>(null),
      canBookings
        ? apiClient.get<PaginatedBookings>("/bookings?pageSize=500", token)
        : Promise.resolve<PaginatedBookings | null>(null),
      canWebsite
        ? websiteStudioApi.getOverview(token).catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([toursData, customersData, bookingsData, websiteData]) => {
        setTours(toursData);
        setCustomers(
          customersData ? customersData.items.map((item) => item.customer) : [],
        );
        setBookings(bookingsData ? bookingsData.items : []);
        setWebsiteOverview(websiteData);
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Genel Bakış"
          subtitle="Acentenizin bugünkü durumuna buradan göz atın."
        />
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  const isBrandNew =
    isOwner &&
    tours.length === 0 &&
    bookings.length === 0 &&
    customers.length === 0;
  const hasAnyData = canTours || canBookings || canCustomers;

  const publishedTours = tours.filter((tour) => tour.status === "published");
  const pendingBookings = bookings.filter(
    (booking) => booking.status === "pending",
  );
  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "confirmed",
  );

  const now = new Date();
  const thisMonthSales = bookings
    .filter((booking) => {
      if (booking.status === "cancelled" || booking.status === "rejected")
        return false;
      const createdAt = new Date(booking.createdAt);
      return (
        createdAt.getFullYear() === now.getFullYear() &&
        createdAt.getMonth() === now.getMonth()
      );
    })
    .reduce((sum, booking) => sum + booking.totalPrice, 0);

  const recentBookings: RecentBooking[] = [...bookings]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5)
    .map((booking) => ({
      id: booking.id,
      reference: booking.reference,
      customerName: booking.customerName,
      tourName: booking.tourName,
      date: booking.createdAt,
      amount: booking.totalPrice,
      status: booking.status,
    }));

  const salesSeries = buildSalesSeries(bookings);
  const tourPerformance = buildTourPerformance(tours, bookings);

  const stats = [
    canBookings && {
      label: "Toplam Rezervasyon",
      value: bookings.length.toLocaleString("tr-TR"),
      href: "/dashboard/bookings",
    },
    canBookings && {
      label: "Bekleyen Rezervasyon",
      value: pendingBookings.length.toLocaleString("tr-TR"),
      href: "/dashboard/bookings?status=pending",
    },
    canBookings && {
      label: "Onaylanan Rezervasyon",
      value: confirmedBookings.length.toLocaleString("tr-TR"),
      href: "/dashboard/bookings?status=confirmed",
    },
    canTours && {
      label: "Yayımlanmış Tur",
      value: publishedTours.length.toLocaleString("tr-TR"),
      href: "/dashboard/tours",
    },
    canCustomers && {
      label: "Toplam Müşteri",
      value: customers.length.toLocaleString("tr-TR"),
      href: "/dashboard/customers",
    },
  ].filter((stat): stat is { label: string; value: string; href: string } =>
    Boolean(stat),
  );

  // Upcoming departures: tours whose start date hasn't passed yet, soonest first.
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const upcomingTours = tours
    .filter((tour) => new Date(tour.startDate).getTime() >= startOfToday)
    .sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    )
    .slice(0, 3);

  const recentlyAddedTours = [...tours]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 3);

  const todoItems: { label: string; href: string }[] = [];
  if (canSettings && !agency?.phone)
    todoItems.push({
      label: "İletişim telefonu eksik",
      href: "/dashboard/settings",
    });
  if (canSettings && !agency?.email)
    todoItems.push({
      label: "İletişim e-postası eksik",
      href: "/dashboard/settings",
    });
  if (canSettings && !agency?.description)
    todoItems.push({
      label: "Acente tanıtım yazısı eksik",
      href: "/dashboard/settings",
    });
  if (websiteOverview && websiteOverview.settings.publishedAt === null) {
    todoItems.push({
      label: "Web siteniz henüz yayınlanmadı",
      href: "/dashboard/website/design",
    });
  } else if (websiteOverview?.settings.hasUnpublishedChanges) {
    todoItems.push({
      label: "Web sitenizde yayınlanmamış değişiklikler var",
      href: "/dashboard/website/design",
    });
  }
  for (const issue of websiteOverview?.missingRequirements ?? []) {
    todoItems.push({ label: issue, href: "/dashboard/website/pages" });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Genel Bakış"
        subtitle="Acentenizin bugünkü durumuna buradan göz atın."
      />

      <PlanSpotlight />

      {!hasAnyData ? (
        <Card>
          <CardContent className="space-y-2 pt-6">
            <p className="text-base font-semibold text-dark">
              Hoş geldiniz{user ? `, ${user.firstName}` : ""}
            </p>
            <p className="text-sm text-muted">
              Sol menüden yetkiniz olan bölümlere ulaşabilirsiniz. Başka bir
              bölüme erişmeniz gerekiyorsa acente yöneticinizden yetki isteyin.
            </p>
          </CardContent>
        </Card>
      ) : isBrandNew ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="Turventa'ya hoş geldiniz"
          description="İlk turunuzu ekleyerek satışa başlayın — rezervasyonlar ve müşteriler geldikçe burada gerçek verilerle takip edebileceksiniz."
          action={
            <Link href="/dashboard/tours/new">
              <Button>
                <Plus className="h-4 w-4" />
                İlk Turunuzu Ekleyin
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stats.map((stat) => (
              <StatCard
                key={stat.label}
                label={stat.label}
                value={stat.value}
                href={stat.href}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            {can("tours.manage") ? (
              <Link href="/dashboard/tours/new">
                <Button variant="outline">
                  <Plus className="h-4 w-4" />
                  Yeni Tur Ekle
                </Button>
              </Link>
            ) : null}
            {canBookings ? (
              <Link href="/dashboard/bookings">
                <Button variant="outline">
                  <CalendarClock className="h-4 w-4" />
                  Rezervasyonları Görüntüle
                </Button>
              </Link>
            ) : null}
            {canCustomers ? (
              <Link href="/dashboard/customers">
                <Button variant="outline">
                  <UserPlus className="h-4 w-4" />
                  {can("customers.manage")
                    ? "Müşteri Ekle"
                    : "Müşterileri Görüntüle"}
                </Button>
              </Link>
            ) : null}
            {agency ? (
              <a
                href={`/agency/${agency.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="outline">
                  <ExternalLink className="h-4 w-4" />
                  Web Sitesini Önizle
                </Button>
              </a>
            ) : null}
          </div>

          {canBookings ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Card className={canTours ? "lg:col-span-2" : "lg:col-span-3"}>
                <CardHeader>
                  <CardTitle>Satış Grafiği</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-2 text-xs text-muted">
                    Bu ay: {formatCurrency(thisMonthSales)}
                  </p>
                  <SalesChart data={salesSeries} />
                </CardContent>
              </Card>

              {canTours ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Tur Performansı</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {tourPerformance.length === 0 ? (
                      <p className="text-sm text-muted">Henüz veri yok.</p>
                    ) : (
                      <TourPerformanceList tours={tourPerformance} />
                    )}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {canTours ? (
              <Card>
                <CardHeader>
                  <CardTitle>Yaklaşan Kalkışlar</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {upcomingTours.length === 0 ? (
                    <p className="text-sm text-muted">
                      Yaklaşan bir tur kalkışı yok.
                    </p>
                  ) : (
                    upcomingTours.map((tour) => (
                      <Link
                        key={tour.id}
                        href={`/dashboard/tours/${tour.id}/edit`}
                        className="flex items-center justify-between gap-3 rounded-md px-1 py-1 text-sm hover:bg-surface"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium text-dark">
                          {tour.name}
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          {formatDate(tour.startDate)}
                        </span>
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>
            ) : null}

            {canBookings ? (
              <Card>
                <CardHeader>
                  <CardTitle>Bekleyen Rezervasyonlar</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingBookings.length === 0 ? (
                    <p className="text-sm text-muted">
                      Bekleyen rezervasyon yok.
                    </p>
                  ) : (
                    <>
                      {pendingBookings.slice(0, 3).map((booking) => (
                        <Link
                          key={booking.id}
                          href={`/dashboard/bookings/${booking.id}`}
                          className="flex items-center justify-between gap-3 rounded-md px-1 py-1 text-sm hover:bg-surface"
                        >
                          <span className="min-w-0 flex-1 truncate font-medium text-dark">
                            {booking.customerName}
                          </span>
                          <Badge variant="warning">
                            {STATUS_LABELS_TR.pending}
                          </Badge>
                        </Link>
                      ))}
                      {pendingBookings.length > 3 ? (
                        <Link
                          href="/dashboard/bookings?status=pending"
                          className="block text-xs font-medium text-brand hover:underline"
                        >
                          {pendingBookings.length - 3} tane daha gör
                        </Link>
                      ) : null}
                    </>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {canTours ? (
              <Card>
                <CardHeader>
                  <CardTitle>Son Eklenen Turlar</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recentlyAddedTours.length === 0 ? (
                    <p className="text-sm text-muted">Henüz tur eklenmedi.</p>
                  ) : (
                    recentlyAddedTours.map((tour) => (
                      <Link
                        key={tour.id}
                        href={`/dashboard/tours/${tour.id}/edit`}
                        className="flex items-center justify-between gap-3 rounded-md px-1 py-1 text-sm hover:bg-surface"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium text-dark">
                          {tour.name}
                        </span>
                        <Map className="h-3.5 w-3.5 shrink-0 text-muted" />
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>

          {todoItems.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Eksik Ayarlar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {todoItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-2.5 rounded-md px-1 py-1.5 text-sm text-dark hover:bg-surface"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                    {item.label}
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {canBookings ? (
            <Card>
              <CardHeader>
                <CardTitle>Son Rezervasyonlar</CardTitle>
              </CardHeader>
              <CardContent>
                {recentBookings.length === 0 ? (
                  <p className="text-sm text-muted">Henüz rezervasyon yok.</p>
                ) : (
                  <RecentBookingsTable bookings={recentBookings} />
                )}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
