"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Copy,
  LogIn,
  Mail,
  MapPin,
  MessageCircleHeart,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Users,
  X,
} from "lucide-react";
import type { DiscountPreviewDTO, TourDepartureDTO, TourDisplayDiscountDTO, TourDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DotGridPattern } from "./decorative";
import { useCustomerAuth } from "@/lib/customer-auth-context";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { getAnalyticsSessionId, track } from "@/lib/analytics";
import { isDemoSlug } from "@/lib/demo/constants";
import { previewDemoDiscount } from "@/lib/demo/discount-codes";
import { formatCurrency, formatDate, formatTourDuration } from "@/lib/utils";

interface PublicBookingConfirmation {
  reference: string;
  tourName: string;
  participantCount: number;
  amountBeforeDiscount: number;
  discountAmount: number;
  totalPrice: number;
  currency: string;
  status: string;
  departureStartDate: string | null;
  departureEndDate: string | null;
}

interface BookingRequestModalProps {
  open: boolean;
  onClose: () => void;
  agencySlug: string;
  tour: TourDTO;
  departures: TourDepartureDTO[];
  /** Departure pre-selected outside the modal (e.g. a date chip on the tour
   * page). Re-applied each time the modal opens, since the modal itself stays
   * mounted (and keeps its own state) while hidden. */
  initialDepartureId?: string;
  /** Traveler counts already chosen on the tour page's price card. */
  initialAdultCount?: number;
  initialChildCount?: number;
  /** The campaign that would auto-apply without a code, if any — shown as a
   * heads-up above the code field. Still re-validated server-side at
   * booking time regardless. */
  discount?: TourDisplayDiscountDTO;
}

const TRUST_POINTS = [
  { icon: ShieldCheck, text: "Bu bir ön talep — ödeme veya kesin rezervasyon anlamına gelmez." },
  { icon: MessageCircleHeart, text: "Acente talebinizi inceleyip sizinle doğrudan iletişime geçer." },
  { icon: Clock, text: "Bilgileriniz yalnızca bu acenteyle paylaşılır, başka yere gönderilmez." },
];

/** A two-panel, decorative booking request experience: a themed trip-summary
 * panel (image, trust points, live price) stays visible on the left while
 * the actual form sits on the right — both on the request form and on the
 * confirmation screen, so the context never disappears. Built as its own
 * modal shell rather than the generic <Modal> so it can use this wider,
 * richer layout. */
export function BookingRequestModal({
  open,
  onClose,
  agencySlug,
  tour,
  departures,
  initialDepartureId,
  initialAdultCount,
  initialChildCount,
  discount,
}: BookingRequestModalProps) {
  const pathname = usePathname();
  const { customer: realCustomer, token: realToken } = useCustomerAuth();
  // On the built-in showcase site the form behaves like the real one but is a
  // sandbox: a sample customer is "signed in", codes are checked locally and
  // nothing is ever sent to the API.
  const isDemo = isDemoSlug(agencySlug);
  const customer = isDemo
    ? ({ firstName: "Ayşe", lastName: "Yılmaz", email: "ayse.yilmaz@ornek.com", phone: "0532 000 00 00" } as unknown as NonNullable<typeof realCustomer>)
    : realCustomer;
  const token = isDemo ? "demo-token" : realToken;
  const formRef = useRef<HTMLFormElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicBookingConfirmation | null>(null);
  const [copied, setCopied] = useState(false);

  const [departureId, setDepartureId] = useState(initialDepartureId ?? departures[0]?.id ?? "");
  const [adultCount, setAdultCount] = useState(1);
  const [childCount, setChildCount] = useState(0);
  // Minted fresh each time the modal opens, so a double-click or a retried
  // network request on the same open replays the same booking instead of
  // creating a duplicate — the server enforces this via a unique index on
  // (customerId, idempotencyKey), this is just the key generator.
  const idempotencyKeyRef = useRef(crypto.randomUUID());

  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [discountPreview, setDiscountPreview] = useState<DiscountPreviewDTO | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingCode, setIsApplyingCode] = useState(false);

  useEffect(() => {
    if (open) {
      setDepartureId(initialDepartureId ?? departures[0]?.id ?? "");
      setAdultCount(initialAdultCount ?? 1);
      setChildCount(initialChildCount ?? 0);
      idempotencyKeyRef.current = crypto.randomUUID();
      track(agencySlug, "booking_form_start", { tourId: tour.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // A preview is only valid for the subtotal it was computed against — any
  // change to the departure or participant counts invalidates it rather
  // than silently showing a stale discount amount.
  useEffect(() => {
    setDiscountPreview(null);
    setDiscountError(null);
  }, [departureId, adultCount, childCount]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const selectedDeparture = departures.find((d) => d.id === departureId) ?? null;
  const maxForSelected = selectedDeparture ? selectedDeparture.remainingCapacity : 0;

  const subtotal = useMemo(() => {
    if (!selectedDeparture) return 0;
    return selectedDeparture.adultPrice * adultCount + selectedDeparture.childPrice * childCount;
  }, [selectedDeparture, adultCount, childCount]);

  const estimatedTotal = discountPreview ? discountPreview.amountAfterDiscount : subtotal;

  async function handleApplyCode() {
    if (!token || !discountCodeInput.trim() || !selectedDeparture) return;
    setIsApplyingCode(true);
    setDiscountError(null);
    if (isDemo) {
      try {
        setDiscountPreview(previewDemoDiscount(discountCodeInput, subtotal));
      } catch (err) {
        setDiscountPreview(null);
        setDiscountError(err instanceof Error ? err.message : "Kod uygulanamadı.");
      }
      setIsApplyingCode(false);
      return;
    }
    try {
      const preview = await apiClient.post<DiscountPreviewDTO>(
        `/public/agencies/${agencySlug}/tours/${tour.slug}/discount/preview`,
        {
          code: discountCodeInput,
          departureId,
          adultCount,
          childCount,
          adultPrice: selectedDeparture.adultPrice,
          childPrice: selectedDeparture.childPrice,
        },
        token
      );
      setDiscountPreview(preview);
      track(agencySlug, "discount_code_applied", { tourId: tour.id, campaignId: preview.campaignId });
    } catch (err) {
      setDiscountPreview(null);
      setDiscountError(err instanceof ApiClientError ? err.message : "Kod uygulanamadı.");
    } finally {
      setIsApplyingCode(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !token) return;

    if (!departureId) {
      setError("Lütfen bir kalkış tarihi seçin.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    setError(null);
    setIsSaving(true);
    track(agencySlug, "booking_submit", { tourId: tour.id });

    if (isDemo) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      const discountAmount = discountPreview?.discountAmount ?? 0;
      setResult({
        reference: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        tourName: tour.name,
        participantCount: adultCount + childCount,
        amountBeforeDiscount: subtotal,
        discountAmount,
        totalPrice: subtotal - discountAmount,
        currency: tour.currency,
        status: "pending",
        departureStartDate: selectedDeparture?.startDate ?? null,
        departureEndDate: selectedDeparture?.endDate ?? null,
      });
      setIsSaving(false);
      return;
    }

    try {
      const confirmation = await apiClient.post<PublicBookingConfirmation>(
        `/public/agencies/${agencySlug}/tours/${tour.slug}/bookings`,
        {
          departureId,
          adultCount,
          childCount,
          notes: formData.get("notes") || undefined,
          idempotencyKey: idempotencyKeyRef.current,
          discountCode: discountPreview ? discountCodeInput.trim() : undefined,
          sessionId: getAnalyticsSessionId(agencySlug) ?? undefined,
        },
        token
      );

      setResult(confirmation);
      formRef.current?.reset();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Rezervasyon talebi gönderilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleClose() {
    onClose();
    // Wait for the close animation/unmount before resetting — avoids a visible
    // flash back to the form while the modal is still fading out.
    setTimeout(() => {
      setResult(null);
      setError(null);
      setCopied(false);
      setDepartureId(departures[0]?.id ?? "");
      setAdultCount(1);
      setChildCount(0);
      setDiscountCodeInput("");
      setDiscountPreview(null);
      setDiscountError(null);
    }, 200);
  }

  function handleCopyReference() {
    if (!result) return;
    navigator.clipboard?.writeText(result.reference).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-dark/55 backdrop-blur-sm" onClick={handleClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        className="relative grid max-h-[94vh] w-full max-w-3xl grid-cols-1 overflow-hidden shadow-lifted md:max-h-[88vh] md:grid-cols-5"
        style={{ borderRadius: "var(--radius-card, 16px)" }}
      >
        {/* Decorative trip-summary panel — desktop only, stays in view through both the form and the success state. */}
        <div className="relative hidden overflow-hidden text-white md:col-span-2 md:flex md:flex-col md:justify-between md:p-7">
          {tour.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tour.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : null}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background: tour.coverImageUrl
                ? "linear-gradient(165deg, color-mix(in srgb, var(--agency-secondary) 92%, black 8%) 10%, color-mix(in srgb, var(--agency-primary) 80%, black 15%) 100%)"
                : "linear-gradient(165deg, var(--agency-secondary), var(--agency-primary))",
              opacity: tour.coverImageUrl ? 0.82 : 1,
            }}
          />
          <DotGridPattern id="booking-modal-dots" className="text-white/[0.08]" />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              Rezervasyon Talebi
            </span>
            <h3 className="mt-4 font-display text-2xl font-semibold leading-tight">{tour.name}</h3>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {tour.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-3.5 w-3.5" />
                {formatTourDuration(tour.durationDays, tour.durationNights)}
              </span>
            </div>
          </div>

          <div className="relative mt-8 space-y-3">
            {TRUST_POINTS.map((point) => (
              <div key={point.text} className="flex items-start gap-2.5">
                <point.icon className="mt-0.5 h-4 w-4 shrink-0 text-white/80" />
                <p className="text-xs leading-relaxed text-white/80">{point.text}</p>
              </div>
            ))}
          </div>

          <div className="relative mt-8 rounded-xl bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {adultCount} yetişkin{childCount ? `, ${childCount} çocuk` : ""}
              </span>
            </div>
            {discountPreview ? (
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-sm text-white/50 line-through">{formatCurrency(subtotal, tour.currency)}</span>
                <span className="text-2xl font-bold">{formatCurrency(estimatedTotal, tour.currency)}</span>
              </div>
            ) : (
              <p className="mt-1.5 text-2xl font-bold">{formatCurrency(estimatedTotal, tour.currency)}</p>
            )}
            <p className="text-[11px] text-white/60">Tahmini rezervasyon tutarı</p>
          </div>
        </div>

        {/* Form / success panel */}
        <div className="relative col-span-1 flex flex-col overflow-y-auto bg-white md:col-span-3">
          <button
            onClick={handleClose}
            aria-label="Kapat"
            className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-dark"
          >
            <X className="h-4 w-4" />
          </button>

          {!customer ? (
            <div className="flex h-full flex-col justify-center p-6 sm:p-8">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)" }}
              >
                <LogIn className="h-7 w-7" style={{ color: "var(--agency-primary)" }} />
              </div>
              <h2 className="mt-4 text-xl font-semibold text-dark">Devam etmek için giriş yapın</h2>
              <p className="mt-1.5 text-sm text-muted">
                Rezervasyon talebi oluşturmak için önce bir hesap oluşturmanız veya giriş yapmanız gerekiyor —
                böylece taleplerinizi ve favorilerinizi daha sonra buradan takip edebilirsiniz.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/agency/${agencySlug}/kayit?redirect=${encodeURIComponent(pathname)}`}
                  className="flex-1"
                >
                  <Button
                    className="w-full text-white hover:brightness-90"
                    style={{ backgroundColor: "var(--agency-primary)" }}
                  >
                    Hesap Oluştur
                  </Button>
                </Link>
                <Link
                  href={`/agency/${agencySlug}/giris?redirect=${encodeURIComponent(pathname)}`}
                  className="flex-1"
                >
                  <Button variant="outline" className="w-full">
                    Giriş Yap
                  </Button>
                </Link>
              </div>
            </div>
          ) : result ? (
            <div className="p-6 sm:p-8">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)" }}
              >
                <CheckCircle2 className="h-7 w-7" style={{ color: "var(--agency-primary)" }} />
              </div>
              {isDemo ? (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                  <strong>Demo modu:</strong> Bu ekran gerçek bir talebin nasıl görüneceğini gösterir; talebiniz kaydedilmedi
                  ve acenteye iletilmedi.
                </p>
              ) : null}
              <h2 className="mt-4 text-xl font-semibold text-dark">Talebiniz alındı</h2>
              <p className="mt-1.5 text-sm text-muted">
                Rezervasyon talebiniz acenteye iletildi. Talebiniz incelendikten sonra size dönüş yapılacaktır.
              </p>

              <div
                className="relative mt-6 overflow-hidden border border-dashed"
                style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 35%, white)", borderRadius: "var(--radius-card, 12px)" }}
              >
                <div
                  className="px-5 py-4 text-white"
                  style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }}
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide text-white/75">
                    Rezervasyon Referansı
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="font-mono text-2xl font-bold">{result.reference}</p>
                    <button
                      type="button"
                      onClick={handleCopyReference}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white/25"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Kopyalandı" : "Kopyala"}
                    </button>
                  </div>
                </div>
                <dl className="space-y-2 bg-white px-5 py-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Tur</dt>
                    <dd className="font-medium text-dark">{result.tourName}</dd>
                  </div>
                  {result.departureStartDate && result.departureEndDate ? (
                    <div className="flex justify-between">
                      <dt className="text-muted">Tarih</dt>
                      <dd className="font-medium text-dark">
                        {formatDate(result.departureStartDate)} – {formatDate(result.departureEndDate)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <dt className="text-muted">Kişi Sayısı</dt>
                    <dd className="font-medium text-dark">{result.participantCount}</dd>
                  </div>
                  {result.discountAmount > 0 ? (
                    <>
                      <div className="flex justify-between">
                        <dt className="text-muted">İndirim Öncesi</dt>
                        <dd className="text-dark line-through">{formatCurrency(result.amountBeforeDiscount, result.currency)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">İndirim</dt>
                        <dd className="font-medium text-emerald-600">-{formatCurrency(result.discountAmount, result.currency)}</dd>
                      </div>
                    </>
                  ) : null}
                  <div className="flex justify-between border-t border-border pt-2">
                    <dt className="text-muted">Tahmini Rezervasyon Tutarı</dt>
                    <dd className="font-semibold" style={{ color: "var(--agency-primary)" }}>
                      {formatCurrency(result.totalPrice, result.currency)}
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="mt-4 text-xs text-muted">
                Bu referans numarasını kaydedin — acente ile iletişiminizde işinize yarayabilir.
              </p>

              <Button
                type="button"
                className="mt-6 w-full text-white hover:brightness-90"
                style={{ backgroundColor: "var(--agency-primary)" }}
                onClick={handleClose}
              >
                Kapat
              </Button>
            </div>
          ) : (
            <div className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-dark">Rezervasyon Talebi</h2>
              <p className="mt-1 text-sm text-muted">{tour.name}</p>

              <form ref={formRef} onSubmit={handleSubmit} className="mt-6 space-y-6">
                {isDemo ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                    <strong>Demo modu:</strong> Form gerçekmiş gibi çalışır ama hiçbir şey kaydedilmez. İndirim kodlarını
                    deneyin: <span className="font-mono font-semibold">KAPADOKYA750</span> veya{" "}
                    <span className="font-mono font-semibold">ERKEN15</span>.
                  </div>
                ) : null}
                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Kalkış Tarihi
                  </p>
                  <Select
                    id="departureId"
                    value={departureId}
                    onChange={(event) => {
                      setDepartureId(event.target.value);
                      setAdultCount(1);
                      setChildCount(0);
                    }}
                    disabled={isSaving}
                    required
                  >
                    {departures.map((departure) => (
                      <option key={departure.id} value={departure.id}>
                        {formatDate(departure.startDate)} – {formatDate(departure.endDate)} ·{" "}
                        {departure.remainingCapacity} kişilik yer
                      </option>
                    ))}
                  </Select>
                  {selectedDeparture ? (
                    <p className="mt-1.5 text-xs text-muted">
                      Yetişkin {formatCurrency(selectedDeparture.adultPrice, tour.currency)} · Çocuk{" "}
                      {formatCurrency(selectedDeparture.childPrice, tour.currency)}
                    </p>
                  ) : null}
                </div>

                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    İletişim Bilgileriniz
                  </p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
                    <span className="inline-flex items-center gap-1.5 text-dark">
                      <User className="h-3.5 w-3.5 text-muted" />
                      {customer?.firstName} {customer?.lastName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-dark">
                      <Mail className="h-3.5 w-3.5 text-muted" />
                      {customer?.email}
                    </span>
                    {customer?.phone ? (
                      <span className="inline-flex items-center gap-1.5 text-dark">
                        <Phone className="h-3.5 w-3.5 text-muted" />
                        {customer.phone}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-xs text-muted">
                    Talep, hesabınızdaki bilgilerle oluşturulur. Değiştirmek için{" "}
                    <Link href={`/agency/${agencySlug}/hesabim`} className="underline">
                      hesap bilgilerinizi
                    </Link>{" "}
                    güncelleyin.
                  </p>
                </div>

                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Katılımcı Sayısı
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="adultCount" className="mb-1.5 block text-sm font-medium text-dark">
                        Yetişkin
                      </label>
                      <Input
                        id="adultCount"
                        name="adultCount"
                        type="number"
                        min={1}
                        max={Math.max(1, maxForSelected)}
                        value={adultCount}
                        onChange={(event) => setAdultCount(Number(event.target.value) || 1)}
                        required
                        disabled={isSaving || !selectedDeparture}
                      />
                    </div>
                    <div>
                      <label htmlFor="childCount" className="mb-1.5 block text-sm font-medium text-dark">
                        Çocuk
                      </label>
                      <Input
                        id="childCount"
                        name="childCount"
                        type="number"
                        min={0}
                        max={Math.max(0, maxForSelected)}
                        value={childCount}
                        onChange={(event) => setChildCount(Number(event.target.value) || 0)}
                        disabled={isSaving || !selectedDeparture}
                      />
                    </div>
                  </div>
                  {selectedDeparture && adultCount + childCount > maxForSelected ? (
                    <p className="mt-1.5 text-xs text-rose-600">
                      Seçilen tarihte en fazla {maxForSelected} kişilik yer var.
                    </p>
                  ) : null}
                </div>

                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                    İndirim Kodu <span className="font-normal normal-case text-muted">(opsiyonel)</span>
                  </p>
                  {discount && !discount.requiresCode ? (
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                      <Tag className="h-3.5 w-3.5" />
                      Bu tur için {discount.discountType === "percentage" ? `%${discount.discountValue}` : formatCurrency(discount.discountValue, tour.currency)} indirim otomatik uygulanacak.
                    </p>
                  ) : null}
                  <div className="flex gap-2">
                    <Input
                      value={discountCodeInput}
                      onChange={(event) => setDiscountCodeInput(event.target.value)}
                      placeholder="Örn. YAZ2027"
                      disabled={isSaving || isApplyingCode || !selectedDeparture}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleApplyCode}
                      disabled={isSaving || isApplyingCode || !discountCodeInput.trim() || !selectedDeparture}
                    >
                      {isApplyingCode ? "Kontrol ediliyor..." : "Uygula"}
                    </Button>
                  </div>
                  {discountError ? <p className="mt-1.5 text-xs text-rose-600">{discountError}</p> : null}
                  {discountPreview ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                      <Tag className="h-3.5 w-3.5" />
                      {discountPreview.campaignName} uygulandı — {formatCurrency(discountPreview.discountAmount, tour.currency)} indirim
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="notes" className="mb-1.5 block text-sm font-medium text-dark">
                    Not <span className="font-normal text-muted">(opsiyonel)</span>
                  </label>
                  <Textarea
                    id="notes"
                    name="notes"
                    maxLength={1000}
                    placeholder="Eklemek istediğiniz bir not varsa buraya yazabilirsiniz."
                    disabled={isSaving}
                  />
                </div>

                <div
                  className="flex items-center justify-between rounded-lg px-4 py-3 text-sm md:hidden"
                  style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 8%, white)" }}
                >
                  <span className="text-muted">Tahmini Toplam Tutar</span>
                  <span className="text-base font-semibold" style={{ color: "var(--agency-primary)" }}>
                    {formatCurrency(estimatedTotal, tour.currency)}
                  </span>
                </div>

                {error ? <p className="text-sm text-rose-600">{error}</p> : null}

                <p className="text-xs leading-relaxed text-muted">
                  Bu bir ön talep oluşturur, ödeme veya kesin rezervasyon anlamına gelmez. Acente sizinle
                  iletişime geçerek talebinizi onaylayacaktır.
                </p>

                <div className="flex justify-end gap-3 border-t border-border pt-5">
                  <Button type="button" variant="outline" onClick={handleClose} disabled={isSaving}>
                    Vazgeç
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving || !selectedDeparture || adultCount + childCount > maxForSelected}
                    style={{ backgroundColor: "var(--agency-primary)" }}
                    className="text-white hover:brightness-90"
                  >
                    {isSaving ? "Gönderiliyor..." : "Talebi Gönder"}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
