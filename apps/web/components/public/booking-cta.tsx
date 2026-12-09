"use client";

import { useState } from "react";
import { CalendarDays, Clock, Minus, Phone, Plus, ShieldCheck, Tag, Mail } from "lucide-react";
import type { AgencyDTO, TourDisplayDiscountDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import { BookingRequestModal } from "./booking-request-modal";
import { AnimatedMoney } from "./motion";
import { isDepartureBookable, useTourBooking } from "./tour-booking-context";

const DAY = new Intl.DateTimeFormat("tr-TR", { day: "2-digit" });
const MONTH = new Intl.DateTimeFormat("tr-TR", { month: "short" });
const FULL_DATE = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const LOW_CAPACITY_THRESHOLD = 5;

interface BookingCTAProps {
  agencySlug: string;
  agency: AgencyDTO;
  tour: TourDTO;
  theme?: WebsiteTheme;
  discount?: TourDisplayDiscountDTO;
}

/** Guaranteed-discount price — only computed (and shown struck through) when
 * no code is required, same rule as tour-card.tsx. A code-required discount
 * is shown as a label only, resolved for real once the visitor enters a code
 * (see BookingRequestModal). The binding total is always recomputed
 * server-side at booking time. */
function computeDiscountedPrice(price: number, discount?: TourDisplayDiscountDTO): number | null {
  if (!discount || discount.requiresCode) return null;
  let rawDiscount = discount.discountType === "percentage" ? (price * discount.discountValue) / 100 : discount.discountValue;
  if (discount.maxDiscountAmount !== null) rawDiscount = Math.min(rawDiscount, discount.maxDiscountAmount);
  return Math.max(0, Math.round((price - rawDiscount) * 100) / 100);
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
  disabled,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const buttonClass =
    "flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-dark transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-dark">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`${label} azalt`}
          className={buttonClass}
          style={{ outlineColor: "var(--agency-primary)" }}
          disabled={disabled || value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-6 text-center text-base font-semibold tabular-nums text-dark" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          aria-label={`${label} artır`}
          className={buttonClass}
          style={{ outlineColor: "var(--agency-primary)" }}
          disabled={disabled || value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function BookingCTA({ agencySlug, agency, tour, theme, discount }: BookingCTAProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { departures, selected, selectDeparture, adults, children, setAdults, setChildren, maxTravelers, subtotal } =
    useTourBooking();
  const bookableDepartures = departures.filter(isDepartureBookable);
  const hasAvailableDepartures = bookableDepartures.length > 0;

  const adultPrice = selected ? selected.adultPrice : tour.pricePerPerson;
  const discountedAdultPrice = computeDiscountedPrice(adultPrice, discount);
  const discountedTotal = selected ? computeDiscountedPrice(subtotal, discount) : null;
  const travelers = adults + children;

  function openModal() {
    setIsModalOpen(true);
  }

  return (
    <>
      <div
        id="rezervasyon"
        data-sharp
        className="overflow-hidden border border-border bg-white shadow-lifted"
        style={{ borderRadius: theme ? "var(--radius-card)" : "0.75rem" }}
      >
        <div aria-hidden className="h-2" style={{ backgroundColor: "var(--agency-primary)" }} />
        <div className="p-6 sm:p-7">
          <p className="text-sm font-medium text-muted">Kişi başı fiyat</p>
          {discountedAdultPrice !== null ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="text-4xl font-bold tracking-tight" style={{ color: "var(--agency-primary)" }}>
                <AnimatedMoney value={discountedAdultPrice} currency={tour.currency} />
              </span>
              <span className="text-lg text-muted line-through">{formatCurrency(adultPrice, tour.currency)}</span>
            </div>
          ) : (
            <p className="mt-1 text-4xl font-bold tracking-tight" style={{ color: "var(--agency-primary)" }}>
              <AnimatedMoney value={adultPrice} currency={tour.currency} />
            </p>
          )}
          {discount ? (
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
              <Tag className="h-3 w-3" />
              {discount.requiresCode
                ? `Kodla ${discount.discountType === "percentage" ? `%${discount.discountValue}` : formatCurrency(discount.discountValue, tour.currency)} indirim`
                : `${discount.discountType === "percentage" ? `%${discount.discountValue}` : formatCurrency(discount.discountValue, tour.currency)} indirim uygulandı`}
            </span>
          ) : null}

          {departures.length > 0 ? (
            <div className="mt-6">
              <p className="mb-2.5 text-sm font-semibold text-dark">Tarih</p>
              <div className="flex flex-wrap gap-2">
                {departures.map((departure) => {
                  const start = new Date(departure.startDate);
                  const isSelected = departure.id === selected?.id;
                  const bookable = isDepartureBookable(departure);
                  const isLow = bookable && departure.remainingCapacity <= LOW_CAPACITY_THRESHOLD;
                  return (
                    <button
                      key={departure.id}
                      type="button"
                      disabled={!bookable}
                      aria-pressed={isSelected}
                      onClick={() => selectDeparture(departure.id)}
                      className={cn(
                        "flex min-w-[4.5rem] flex-col items-center rounded-xl border-2 px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                        !bookable
                          ? "cursor-not-allowed border-border bg-surface text-muted opacity-60"
                          : isSelected
                            ? "text-white"
                            : "border-border bg-white text-dark hover:bg-surface"
                      )}
                      style={{
                        outlineColor: "var(--agency-primary)",
                        ...(isSelected && bookable
                          ? { backgroundColor: "var(--agency-primary)", borderColor: "var(--agency-primary)" }
                          : {}),
                      }}
                    >
                      <span className="font-semibold">
                        {DAY.format(start)} {MONTH.format(start)}
                      </span>
                      {!bookable ? (
                        <span className="text-[11px]">{departure.status === "cancelled" ? "İptal" : "Dolu"}</span>
                      ) : isLow ? (
                        <span className={cn("text-[11px]", isSelected ? "text-white/90" : "text-amber-700")}>
                          Son {departure.remainingCapacity} yer
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {selected ? (
                <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {FULL_DATE.format(new Date(selected.startDate))}
                    {selected.endDate !== selected.startDate ? ` – ${FULL_DATE.format(new Date(selected.endDate))}` : ""}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}

          {hasAvailableDepartures && selected ? (
            <div className="mt-6 space-y-4 border-t border-border pt-6">
              <Stepper
                label="Yetişkin"
                hint={formatCurrency(selected.adultPrice, tour.currency)}
                value={adults}
                min={1}
                max={Math.max(1, maxTravelers - children)}
                onChange={setAdults}
              />
              <Stepper
                label="Çocuk"
                hint={formatCurrency(selected.childPrice, tour.currency)}
                value={children}
                min={0}
                max={Math.max(0, maxTravelers - adults)}
                onChange={setChildren}
              />
              <p className="text-xs text-muted">
                Bu tarihte en fazla {maxTravelers} kişilik yer var.
              </p>
            </div>
          ) : null}

          {hasAvailableDepartures && selected ? (
            <div className="mt-6 rounded-xl p-4" style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 7%, white)" }}>
              <div className="flex items-baseline justify-between text-sm text-muted">
                <span>
                  {adults} yetişkin{children ? ` + ${children} çocuk` : ""}
                </span>
                <span className={discountedTotal !== null ? "line-through" : "font-semibold text-dark"}>
                  {formatCurrency(subtotal, tour.currency)}
                </span>
              </div>
              {discountedTotal !== null ? (
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-dark">Kampanya ile toplam</span>
                  <span className="text-2xl font-bold" style={{ color: "var(--agency-primary)" }}>
                    <AnimatedMoney value={discountedTotal} currency={tour.currency} />
                  </span>
                </div>
              ) : (
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-dark">Toplam</span>
                  <span className="text-2xl font-bold" style={{ color: "var(--agency-primary)" }}>
                    <AnimatedMoney value={subtotal} currency={tour.currency} />
                  </span>
                </div>
              )}
              {discountedTotal !== null || discount?.requiresCode ? (
                <p className="mt-1 text-[11px] text-muted">İndirim tutarı talep adımında kesinleşir.</p>
              ) : null}
            </div>
          ) : null}

          {hasAvailableDepartures ? (
            <>
              <Button
                size="lg"
                className="mt-6 h-14 w-full text-base text-white shadow-card hover:brightness-90"
                style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
                onClick={openModal}
                disabled={!selected || travelers > maxTravelers}
              >
                Rezervasyon Talebi Oluştur
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Talebiniz acenteye iletilir, ödeme gerektirmez.
              </p>
            </>
          ) : (
            <>
              <Button size="lg" className="mt-6 h-14 w-full text-base" disabled>
                Rezervasyon Yap
              </Button>
              <p className="mt-3 text-center text-sm text-muted">Bu tur için şu anda müsait bir kalkış tarihi bulunmuyor.</p>
            </>
          )}
        </div>

        {agency.phone || agency.email ? (
          <div className="border-t border-border bg-surface px-6 py-5 sm:px-7">
            <p className="text-sm font-semibold text-dark">Sorularınız mı var?</p>
            <p className="mt-0.5 text-xs text-muted">İptal ve değişiklik koşulları için acenteyle iletişime geçin.</p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              {agency.phone ? (
                <a href={`tel:${agency.phone}`} className="inline-flex items-center gap-2 font-medium text-dark hover:underline">
                  <Phone className="h-4 w-4" style={{ color: "var(--agency-primary)" }} />
                  {agency.phone}
                </a>
              ) : null}
              {agency.email ? (
                <a href={`mailto:${agency.email}`} className="inline-flex items-center gap-2 break-all font-medium text-dark hover:underline">
                  <Mail className="h-4 w-4 shrink-0" style={{ color: "var(--agency-primary)" }} />
                  {agency.email}
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Mobile-only sticky booking bar — the price card sits below the whole
          page on a phone, so this keeps price + CTA reachable without
          covering content (the page reserves bottom padding for it). */}
      <div
        data-print-hide
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 shadow-lifted backdrop-blur lg:hidden"
      >
        <div className="container flex items-center justify-between gap-4 !px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[11px] text-muted">
              {selected ? (
                <>
                  <Clock className="h-3 w-3" />
                  {DAY.format(new Date(selected.startDate))} {MONTH.format(new Date(selected.startDate))} · {travelers} kişi
                </>
              ) : (
                "Kişi başı"
              )}
            </p>
            <p className="truncate text-lg font-bold" style={{ color: "var(--agency-primary)" }}>
              {formatCurrency(selected ? (discountedTotal ?? subtotal) : adultPrice, tour.currency)}
            </p>
          </div>
          {hasAvailableDepartures ? (
            <Button
              className="h-12 shrink-0 px-6 text-base text-white hover:brightness-90"
              style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
              disabled={!selected}
              onClick={openModal}
            >
              Rezervasyon Yap
            </Button>
          ) : (
            <Button className="h-12 shrink-0 px-6" disabled>
              Tarih Yok
            </Button>
          )}
        </div>
      </div>

      <BookingRequestModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        agencySlug={agencySlug}
        tour={tour}
        departures={bookableDepartures}
        initialDepartureId={selected?.id}
        initialAdultCount={adults}
        initialChildCount={children}
        discount={discount}
      />
    </>
  );
}
