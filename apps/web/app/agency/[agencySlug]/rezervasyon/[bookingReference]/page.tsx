import type { Metadata } from "next";
import { CalendarSearch, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PrintButton } from "@/components/public/print-button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getAgencyBySlug, getBookingByReference } from "@/lib/public-site";

interface BookingDetailProps {
  params: Promise<{ agencySlug: string; bookingReference: string }>;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Bekliyor",
  confirmed: "Onaylandı",
  completed: "Tamamlandı",
  cancelled: "İptal Edildi",
};

const STATUS_VARIANTS: Record<string, "warning" | "success" | "default" | "neutral"> = {
  pending: "warning",
  confirmed: "success",
  completed: "default",
  cancelled: "neutral",
};

export async function generateMetadata({ params }: BookingDetailProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  return { title: agency ? `Rezervasyon | ${agency.name}` : "Rezervasyon" };
}

export default async function BookingDetailPage({ params }: BookingDetailProps) {
  const { agencySlug, bookingReference } = await params;
  const booking = await getBookingByReference(agencySlug, bookingReference);

  if (!booking) {
    return (
      <div className="container max-w-xl py-16 sm:py-20">
        <EmptyState
          icon={<CalendarSearch className="h-5 w-5" />}
          title="Rezervasyon bulunamadı"
          description={`"${bookingReference}" numaralı bir rezervasyon bulunamadı. Referans numarasını kontrol edip tekrar deneyin.`}
        />
      </div>
    );
  }

  return (
    <div className="container max-w-xl py-16 sm:py-20">
      <p className="text-center text-sm font-medium text-muted">Rezervasyon Detayı</p>
      <div className="mt-2 flex justify-center">
        <PrintButton />
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-white shadow-card">
        {booking.tourCoverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={booking.tourCoverImageUrl} alt="" className="h-40 w-full object-cover" />
        ) : (
          <div
            className="h-3"
            style={{ background: "linear-gradient(90deg, var(--agency-secondary), var(--agency-primary))" }}
          />
        )}

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-xl font-semibold tracking-tight text-dark">{booking.tourName}</h2>
            <Badge variant={STATUS_VARIANTS[booking.status] ?? "neutral"}>
              {STATUS_LABELS[booking.status] ?? booking.status}
            </Badge>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {booking.tourLocation}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {booking.participantCount} kişi
            </span>
          </div>
        </div>

        {/* Perforated boarding-pass-style divider between the trip summary and the ticket stub */}
        <div className="relative my-1 h-0 border-t border-dashed border-border">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-surface" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-surface" />
        </div>

        <div className="p-6 sm:p-7">
          <p className="mb-4 font-mono text-lg font-semibold tracking-wide text-dark">{booking.reference}</p>

          <dl className="space-y-2.5 text-sm">
            {booking.departureStartDate && booking.departureEndDate ? (
              <div className="flex justify-between">
                <dt className="text-muted">Tur Tarihi</dt>
                <dd className="text-dark">
                  {formatDate(booking.departureStartDate)} – {formatDate(booking.departureEndDate)}
                </dd>
              </div>
            ) : null}
            {booking.adultCount !== null ? (
              <div className="flex justify-between">
                <dt className="text-muted">Yetişkin / Çocuk</dt>
                <dd className="text-dark">
                  {booking.adultCount} yetişkin{booking.childCount ? `, ${booking.childCount} çocuk` : ""}
                </dd>
              </div>
            ) : null}
            {booking.discountAmount > 0 ? (
              <>
                <div className="flex justify-between">
                  <dt className="text-muted">İndirim Öncesi</dt>
                  <dd className="text-dark line-through">{formatCurrency(booking.amountBeforeDiscount, booking.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">İndirim</dt>
                  <dd className="font-medium text-emerald-600">-{formatCurrency(booking.discountAmount, booking.currency)}</dd>
                </div>
              </>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted">Tahmini Tutar</dt>
              <dd className="font-semibold text-dark">{formatCurrency(booking.totalPrice, booking.currency)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Talep Tarihi</dt>
              <dd className="text-dark">{formatDate(booking.createdAt)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <p className="mt-5 text-center text-xs text-muted">
        Rezervasyonunuzla ilgili sorularınız için doğrudan acente ile iletişime geçebilirsiniz.
      </p>
    </div>
  );
}
