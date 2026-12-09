"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CalendarCheck, Heart, LogOut, Mail, Phone, User as UserIcon } from "lucide-react";
import type { TourDTO, WebsiteTheme } from "@turventa/shared";
import type { BookingListItem } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { TourCard } from "@/components/public/tour-card";
import { useCustomerAuth, ApiClientError } from "@/lib/customer-auth-context";
import { apiClient } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  pending: "Bekliyor",
  confirmed: "Onaylandı",
  completed: "Tamamlandı",
  cancelled: "İptal Edildi",
  rejected: "Reddedildi",
};

const STATUS_VARIANTS: Record<string, "warning" | "success" | "default" | "neutral"> = {
  pending: "warning",
  confirmed: "success",
  completed: "default",
  cancelled: "neutral",
  rejected: "neutral",
};

export default function CustomerAccountPage() {
  const router = useRouter();
  const params = useParams<{ agencySlug: string }>();
  const { customer, token, isLoading, logout, setCustomer } = useCustomerAuth();

  const [theme, setTheme] = useState<WebsiteTheme | undefined>(undefined);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [favorites, setFavorites] = useState<TourDTO[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !customer) {
      router.replace(`/agency/${params.agencySlug}/giris?redirect=${encodeURIComponent(`/agency/${params.agencySlug}/hesabim`)}`);
    }
  }, [isLoading, customer, router, params.agencySlug]);

  useEffect(() => {
    if (customer) {
      setFirstName(customer.firstName);
      setLastName(customer.lastName);
      setPhone(customer.phone ?? "");
    }
  }, [customer]);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiClient.get<BookingListItem[]>(`/public/agencies/${params.agencySlug}/account/bookings`, token),
      apiClient.get<TourDTO[]>(`/public/agencies/${params.agencySlug}/favorites`, token),
      apiClient.get<{ theme: WebsiteTheme }>(`/public/agencies/${params.agencySlug}/website`),
    ])
      .then(([bookingsData, favoritesData, websiteData]) => {
        setBookings(bookingsData);
        setFavorites(favoritesData);
        setTheme(websiteData.theme);
      })
      .finally(() => setIsLoadingData(false));
  }, [token, params.agencySlug]);

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setSaveError(null);
    setSaveMessage(null);
    setIsSaving(true);
    try {
      const data = await apiClient.patch<{ customer: typeof customer }>(
        `/public/agencies/${params.agencySlug}/auth/me`,
        { firstName, lastName, phone: phone || undefined },
        token
      );
      if (data.customer) setCustomer(data.customer);
      setSaveMessage("Bilgileriniz güncellendi.");
    } catch (err) {
      setSaveError(err instanceof ApiClientError ? err.message : "Güncellenemedi, lütfen tekrar deneyin.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleLogout() {
    logout();
    router.push(`/agency/${params.agencySlug}`);
  }

  if (isLoading || !customer) {
    return (
      <div className="container py-16 text-center text-sm text-muted">Yükleniyor...</div>
    );
  }

  return (
    <div className="container max-w-4xl py-12 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--agency-primary)" }}>
            Hesabım
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-dark sm:text-3xl">
            Merhaba, {customer.firstName}
          </h1>
        </div>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </Button>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="space-y-10 lg:col-span-2">
          <section>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-dark">
              <CalendarCheck className="h-5 w-5" style={{ color: "var(--agency-primary)" }} />
              Rezervasyonlarım
            </h2>
            <div className="mt-4">
              {isLoadingData ? (
                <p className="text-sm text-muted">Yükleniyor...</p>
              ) : bookings.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheck className="h-5 w-5" />}
                  title="Henüz rezervasyon talebiniz yok"
                  description="Bir tur seçip rezervasyon talebi oluşturduğunuzda burada listelenecek."
                  action={
                    <Link href={`/agency/${params.agencySlug}/turlar`}>
                      <Button>Turları İncele</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-white p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-dark">{booking.tourName}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted">{booking.reference}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {booking.departureStartDate ? formatDate(booking.departureStartDate) : formatDate(booking.createdAt)}
                          {" · "}
                          {formatCurrency(booking.totalPrice, booking.currency)}
                        </p>
                      </div>
                      <Badge variant={STATUS_VARIANTS[booking.status] ?? "neutral"}>
                        {STATUS_LABELS[booking.status] ?? booking.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-dark">
              <Heart className="h-5 w-5" style={{ color: "var(--agency-primary)" }} />
              Favorilerim
            </h2>
            <div className="mt-4">
              {isLoadingData ? (
                <p className="text-sm text-muted">Yükleniyor...</p>
              ) : favorites.length === 0 ? (
                <EmptyState
                  icon={<Heart className="h-5 w-5" />}
                  title="Henüz favori turunuz yok"
                  description="Beğendiğiniz turları favorilere ekleyerek daha sonra kolayca bulabilirsiniz."
                  action={
                    <Link href={`/agency/${params.agencySlug}/turlar`}>
                      <Button>Turları Keşfet</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {favorites.map((tour) => (
                    <TourCard key={tour.id} agencySlug={params.agencySlug} tour={tour} theme={theme} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <div>
          <section className="rounded-lg border border-border bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
              <UserIcon className="h-4 w-4" />
              Hesap Bilgileri
            </h2>
            <div className="mt-3 space-y-1.5 text-sm">
              <p className="flex items-center gap-2 text-dark">
                <Mail className="h-3.5 w-3.5 text-muted" />
                {customer.email}
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-3 border-t border-border pt-5">
              <div>
                <label htmlFor="firstName" className="mb-1.5 block text-xs font-medium text-dark">
                  Ad
                </label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  required
                  disabled={isSaving}
                />
              </div>
              <div>
                <label htmlFor="lastName" className="mb-1.5 block text-xs font-medium text-dark">
                  Soyad
                </label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  required
                  disabled={isSaving}
                />
              </div>
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-dark">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3 w-3" />
                    Telefon
                  </span>
                </label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  disabled={isSaving}
                />
              </div>

              {saveError ? <p className="text-xs text-rose-600">{saveError}</p> : null}
              {saveMessage ? <p className="text-xs text-emerald-600">{saveMessage}</p> : null}

              <Button type="submit" variant="outline" className="w-full" disabled={isSaving}>
                {isSaving ? "Kaydediliyor..." : "Bilgileri Güncelle"}
              </Button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
