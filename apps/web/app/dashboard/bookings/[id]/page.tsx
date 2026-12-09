"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { ALLOWED_TRANSITIONS, STATUS_BADGE_VARIANT, STATUS_LABELS_TR } from "@/lib/booking-transitions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { BookingDetailResponse } from "@/lib/types";
import type { BookingStatus } from "@turventa/shared";

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: "Tahsil Edilmedi",
  partial: "Kısmi Tahsil Edildi",
  paid: "Tahsil Edildi",
  refunded: "İade Edildi",
};

const SOURCE_LABELS: Record<string, string> = {
  dashboard: "Acente Paneli",
  public_website: "Web Sitesi",
};

export default function BookingDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { token, can } = useAuthContext();
  const canManage = can("bookings.manage");

  const [data, setData] = useState<BookingDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [statusNote, setStatusNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<BookingStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [paymentType, setPaymentType] = useState<"payment" | "refund">("payment");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<BookingDetailResponse>(`/bookings/${params.id}`, token)
      .then(setData)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Rezervasyon yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, params.id]);

  useEffect(load, [load]);

  async function handleTransition(status: BookingStatus) {
    if (!token) return;
    setStatusError(null);
    setPendingStatus(status);
    try {
      await apiClient.patch(`/bookings/${params.id}`, { status, note: statusNote.trim() || undefined }, token);
      setStatusNote("");
      load();
    } catch (err) {
      setStatusError(err instanceof ApiClientError ? err.message : "Durum güncellenemedi.");
    } finally {
      setPendingStatus(null);
    }
  }

  async function handleAddPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setPaymentError(null);
    setIsSavingPayment(true);
    try {
      await apiClient.post(
        `/bookings/${params.id}/payments`,
        { type: paymentType, amount: Number(paymentAmount), note: paymentNote.trim() || undefined },
        token
      );
      setPaymentAmount("");
      setPaymentNote("");
      load();
    } catch (err) {
      setPaymentError(err instanceof ApiClientError ? err.message : "İşlem kaydedilemedi.");
    } finally {
      setIsSavingPayment(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Rezervasyon Detayı" subtitle="Yükleniyor..." />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Rezervasyon Detayı" />
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadError ?? "Rezervasyon bulunamadı."}
        </div>
        <Button variant="outline" onClick={() => router.push("/dashboard/bookings")}>
          <ArrowLeft className="h-4 w-4" />
          Rezervasyonlara Dön
        </Button>
      </div>
    );
  }

  const { booking, statusHistory, payments } = data;
  const nextStatuses = ALLOWED_TRANSITIONS[booking.status];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/bookings"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Rezervasyonlar
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xl font-semibold text-dark">{booking.reference}</p>
          <p className="mt-1 text-sm text-muted">Oluşturulma: {formatDate(booking.createdAt)}</p>
        </div>
        <Badge variant={STATUS_BADGE_VARIANT[booking.status]}>{STATUS_LABELS_TR[booking.status]}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Tur ve Kalkış Tarihi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {booking.tour ? (
                <Link href={`/dashboard/tours/${booking.tour.id}/edit`} className="font-medium text-brand hover:underline">
                  {booking.tour.name}
                </Link>
              ) : (
                <p className="text-muted">Tur kaydı bulunamadı.</p>
              )}
              {booking.departure ? (
                <p className="text-muted">
                  {formatDate(booking.departure.startDate)} – {formatDate(booking.departure.endDate)}
                </p>
              ) : (
                <p className="text-muted">Bu rezervasyon bir kalkış tarihine bağlı değil (eski kayıt).</p>
              )}
              <p className="text-muted">
                {booking.adultCount !== null ? (
                  <>
                    {booking.adultCount} yetişkin
                    {booking.childCount ? `, ${booking.childCount} çocuk` : ""}
                  </>
                ) : (
                  `${booking.participantCount} kişi`
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Müşteri</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {booking.customer ? (
                <>
                  <Link
                    href={`/dashboard/customers/${booking.customer.id}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {booking.customer.firstName} {booking.customer.lastName}
                  </Link>
                  <p className="flex items-center gap-1.5 text-muted">
                    <Mail className="h-3.5 w-3.5" />
                    {booking.customer.email}
                  </p>
                  {booking.customer.phone ? (
                    <p className="flex items-center gap-1.5 text-muted">
                      <Phone className="h-3.5 w-3.5" />
                      {booking.customer.phone}
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-muted">Müşteri kaydı bulunamadı.</p>
              )}
              {booking.notes ? (
                <div className="mt-3 rounded-md border border-border bg-surface p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Müşteri Notu</p>
                  <p className="mt-1 whitespace-pre-line text-dark">{booking.notes}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Durum Yönetimi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!canManage ? (
                <p className="text-sm text-muted">
                  Rezervasyon durumunu değiştirme yetkiniz yok; yalnızca görüntüleyebilirsiniz.
                </p>
              ) : nextStatuses.length === 0 ? (
                <p className="text-sm text-muted">
                  Bu rezervasyon &quot;{STATUS_LABELS_TR[booking.status]}&quot; durumunda — başka bir duruma
                  geçirilemez.
                </p>
              ) : (
                <>
                  <div>
                    <label htmlFor="status-note" className="mb-1.5 block text-sm font-medium text-dark">
                      Not <span className="font-normal text-muted">(opsiyonel)</span>
                    </label>
                    <Textarea
                      id="status-note"
                      value={statusNote}
                      onChange={(event) => setStatusNote(event.target.value)}
                      placeholder="Durum değişikliği için bir not ekleyin"
                      rows={2}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {nextStatuses.map((status) => (
                      <Button
                        key={status}
                        variant={status === "cancelled" || status === "rejected" ? "outline" : "default"}
                        disabled={pendingStatus !== null}
                        onClick={() => handleTransition(status)}
                      >
                        {pendingStatus === status ? "Kaydediliyor..." : STATUS_LABELS_TR[status]}
                      </Button>
                    ))}
                  </div>
                </>
              )}
              {statusError ? <p className="text-sm text-rose-600">{statusError}</p> : null}

              {statusHistory.length > 0 ? (
                <div className="border-t border-border pt-4">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">Durum Geçmişi</p>
                  <ol className="space-y-3">
                    {statusHistory.map((entry) => (
                      <li key={entry.id} className="text-sm">
                        <p className="text-dark">
                          {entry.fromStatus ? STATUS_LABELS_TR[entry.fromStatus] : "Oluşturuldu"}
                          {entry.fromStatus ? " → " : ""}
                          <span className="font-medium">{STATUS_LABELS_TR[entry.toStatus]}</span>
                        </p>
                        <p className="text-xs text-muted">{formatDate(entry.createdAt)}</p>
                        {entry.note ? <p className="mt-0.5 text-xs text-muted">&quot;{entry.note}&quot;</p> : null}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Fiyat Dökümü</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {booking.adultPriceSnapshot !== null ? (
                <div className="flex justify-between">
                  <span className="text-muted">
                    Yetişkin ({booking.adultCount} × {formatCurrency(booking.adultPriceSnapshot, booking.currency)})
                  </span>
                  <span className="text-dark">
                    {formatCurrency(booking.adultPriceSnapshot * (booking.adultCount ?? 0), booking.currency)}
                  </span>
                </div>
              ) : null}
              {booking.childPriceSnapshot !== null && booking.childCount ? (
                <div className="flex justify-between">
                  <span className="text-muted">
                    Çocuk ({booking.childCount} × {formatCurrency(booking.childPriceSnapshot, booking.currency)})
                  </span>
                  <span className="text-dark">
                    {formatCurrency(booking.childPriceSnapshot * booking.childCount, booking.currency)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <span className="text-dark">Toplam</span>
                <span className="text-dark">{formatCurrency(booking.totalPrice, booking.currency)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted">
                <span>Bu fiyat rezervasyon anında kaydedilmiştir; sonradan tur fiyatı değişse bile değişmez.</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tahsilat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Durum</span>
                  <Badge
                    variant={
                      booking.paymentStatus === "paid"
                        ? "success"
                        : booking.paymentStatus === "partial"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {PAYMENT_STATUS_LABELS[booking.paymentStatus] ?? booking.paymentStatus}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Tahsil Edilen</span>
                  <span className="text-dark">{formatCurrency(booking.collectedAmount, booking.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Kalan</span>
                  <span className="text-dark">{formatCurrency(booking.remainingAmount, booking.currency)}</span>
                </div>
              </div>

              {canManage ? (
              <form onSubmit={handleAddPayment} className="space-y-3 border-t border-border pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    value={paymentType}
                    onChange={(event) => setPaymentType(event.target.value as "payment" | "refund")}
                  >
                    <option value="payment">Tahsilat</option>
                    <option value="refund">İade</option>
                  </Select>
                  <Input
                    type="number"
                    min={0.01}
                    step="0.01"
                    placeholder="Tutar"
                    value={paymentAmount}
                    onChange={(event) => setPaymentAmount(event.target.value)}
                    required
                  />
                </div>
                <Input
                  placeholder="Not (opsiyonel) — örn. nakit, havale"
                  value={paymentNote}
                  onChange={(event) => setPaymentNote(event.target.value)}
                />
                {paymentError ? <p className="text-sm text-rose-600">{paymentError}</p> : null}
                <Button type="submit" size="sm" disabled={isSavingPayment} className="w-full">
                  {isSavingPayment ? "Kaydediliyor..." : "Kaydet"}
                </Button>
              </form>
              ) : null}

              {payments.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-4">
                  {payments.map((payment) => (
                    <div key={payment.id} className="flex items-center justify-between text-xs">
                      <div>
                        <span className={payment.type === "refund" ? "text-rose-600" : "text-emerald-700"}>
                          {payment.type === "refund" ? "İade" : "Tahsilat"}
                        </span>
                        <span className="ml-2 text-muted">{formatDate(payment.createdAt)}</span>
                        {payment.note ? <p className="text-muted">{payment.note}</p> : null}
                      </div>
                      <span className="font-medium text-dark">
                        {formatCurrency(payment.amount, booking.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kaynak</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted">
              {SOURCE_LABELS[booking.source] ?? booking.source}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
