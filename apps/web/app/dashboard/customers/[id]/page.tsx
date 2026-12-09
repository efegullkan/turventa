"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarClock, Mail, MapPin, Pencil, Phone, Tag } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { BookingsTable } from "@/components/dashboard/bookings-table";
import { CustomerActivityTimeline } from "@/components/dashboard/customer-activity-timeline";
import { CustomerTasksPanel } from "@/components/dashboard/customer-tasks-panel";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CustomerWithBookings } from "@/lib/types";
import type { BookingStatus, CustomerDTO } from "@turventa/shared";

const SOURCE_LABELS: Record<string, string> = { manual: "Manuel Kayıt", website: "Web Sitesi" };

export default function CustomerDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { token, can } = useAuthContext();
  const canManage = can("customers.manage");

  const [data, setData] = useState<CustomerWithBookings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    apiClient
      .get<CustomerWithBookings>(`/customers/${params.id}`, token)
      .then(setData)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Müşteri yüklenemedi."))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token, params.id]);

  function handleStatusChange(bookingId: string, status: BookingStatus) {
    setData((prev) =>
      prev
        ? { ...prev, bookings: prev.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)) }
        : prev
    );
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const formData = new FormData(event.currentTarget);
    const tags = String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setEditError(null);
    setIsSaving(true);
    try {
      const updated = await apiClient.patch<CustomerDTO>(
        `/customers/${params.id}`,
        {
          firstName: formData.get("firstName"),
          lastName: formData.get("lastName"),
          email: formData.get("email"),
          phone: formData.get("phone") || null,
          city: formData.get("city") || null,
          tags,
        },
        token
      );
      setData((prev) => (prev ? { ...prev, customer: updated } : prev));
      setIsEditOpen(false);
    } catch (err) {
      setEditError(err instanceof ApiClientError ? err.message : "Güncellenemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Müşteri Detayı" subtitle="Yükleniyor..." />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Müşteri Detayı" />
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadError ?? "Müşteri bulunamadı."}
        </div>
        <Button variant="outline" onClick={() => router.push("/dashboard/customers")}>
          <ArrowLeft className="h-4 w-4" />
          Müşterilere Dön
        </Button>
      </div>
    );
  }

  const { customer, bookings, stats, nextFollowUpAt } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/customers"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Müşteriler
        </Link>
      </div>

      <PageHeader
        title={`${customer.firstName} ${customer.lastName}`}
        subtitle={`Müşteri kaydı — ${formatDate(customer.createdAt)} tarihinden beri · ${
          customer.source ? SOURCE_LABELS[customer.source] : "Kaynak bilinmiyor"
        }`}
        actions={
          canManage ? (
            <Button variant="outline" onClick={() => { setEditError(null); setIsEditOpen(true); }}>
              <Pencil className="h-4 w-4" />
              Düzenle
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted">Toplam Rezervasyon</p>
            <p className="mt-1 text-xl font-semibold text-dark">{stats.bookingCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted">Gerçekleşen Harcama</p>
            <p className="mt-1 text-xl font-semibold text-dark">{formatCurrency(stats.totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted">Son Rezervasyon</p>
            <p className="mt-1 text-xl font-semibold text-dark">
              {stats.lastBookingAt ? formatDate(stats.lastBookingAt) : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted">Sonraki Takip</p>
            <p className="mt-1 text-xl font-semibold text-dark">
              {nextFollowUpAt ? formatDate(nextFollowUpAt) : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>İletişim Bilgileri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="flex items-center gap-1.5 text-dark">
            <Mail className="h-3.5 w-3.5 text-muted" />
            {customer.email}
          </p>
          {customer.phone ? (
            <p className="flex items-center gap-1.5 text-dark">
              <Phone className="h-3.5 w-3.5 text-muted" />
              {customer.phone}
            </p>
          ) : null}
          {customer.city ? (
            <p className="flex items-center gap-1.5 text-dark">
              <MapPin className="h-3.5 w-3.5 text-muted" />
              {customer.city}
            </p>
          ) : null}
          {customer.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Tag className="h-3.5 w-3.5 text-muted" />
              {customer.tags.map((tag) => (
                <Badge key={tag} variant="neutral">
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-dark">Rezervasyonları ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="Henüz rezervasyonu yok"
                description="Bu müşteri adına henüz rezervasyon oluşturulmamış."
              />
            ) : (
              <BookingsTable bookings={bookings} onStatusChange={handleStatusChange} />
            )}
          </div>

          <CustomerActivityTimeline customerId={customer.id} />
        </div>

        <div>
          <CustomerTasksPanel customerId={customer.id} />
        </div>
      </div>

      <Modal open={isEditOpen} onClose={() => setIsEditOpen(false)} title="Müşteriyi Düzenle">
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="editFirstName" className="mb-1.5 block text-sm font-medium text-dark">
                Ad
              </label>
              <Input id="editFirstName" name="firstName" defaultValue={customer.firstName} required />
            </div>
            <div>
              <label htmlFor="editLastName" className="mb-1.5 block text-sm font-medium text-dark">
                Soyad
              </label>
              <Input id="editLastName" name="lastName" defaultValue={customer.lastName} required />
            </div>
          </div>
          <div>
            <label htmlFor="editEmail" className="mb-1.5 block text-sm font-medium text-dark">
              E-posta
            </label>
            <Input id="editEmail" name="email" type="email" defaultValue={customer.email} required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="editPhone" className="mb-1.5 block text-sm font-medium text-dark">
                Telefon
              </label>
              <Input id="editPhone" name="phone" defaultValue={customer.phone ?? ""} />
            </div>
            <div>
              <label htmlFor="editCity" className="mb-1.5 block text-sm font-medium text-dark">
                Şehir
              </label>
              <Input id="editCity" name="city" defaultValue={customer.city ?? ""} />
            </div>
          </div>
          <div>
            <label htmlFor="editTags" className="mb-1.5 block text-sm font-medium text-dark">
              Etiketler <span className="font-normal text-muted">(virgülle ayırın)</span>
            </label>
            <Input id="editTags" name="tags" defaultValue={customer.tags.join(", ")} />
          </div>

          {editError ? <p className="text-sm text-rose-600">{editError}</p> : null}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)} disabled={isSaving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
