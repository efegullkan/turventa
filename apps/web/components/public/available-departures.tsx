"use client";

import { CalendarDays, Check, Users } from "lucide-react";
import type { TourDepartureDTO } from "@turventa/shared";
import { cn, formatCurrency } from "@/lib/utils";
import { isDepartureBookable, useTourBooking } from "./tour-booking-context";

const DAY = new Intl.DateTimeFormat("tr-TR", { day: "2-digit" });
const MONTH = new Intl.DateTimeFormat("tr-TR", { month: "short" });
const YEAR = new Intl.DateTimeFormat("tr-TR", { year: "numeric" });
const WEEKDAY = new Intl.DateTimeFormat("tr-TR", { weekday: "long" });
const SHORT_DATE = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });

const LOW_CAPACITY_THRESHOLD = 5;

function rangeLabel(departure: TourDepartureDTO): string {
  const start = new Date(departure.startDate);
  const end = new Date(departure.endDate);
  if (start.toDateString() === end.toDateString()) return SHORT_DATE.format(start);
  return `${SHORT_DATE.format(start)} – ${SHORT_DATE.format(end)}`;
}

/** The tour's departure dates as selectable cards. Choosing one updates the
 * shared booking state, so the price card beside it immediately shows that
 * date's price and total. Cancelled and sold-out dates stay visible (a
 * visitor should know they exist) but cannot be picked. */
export function AvailableDepartures({ currency }: { currency: string }) {
  const { departures, selected, selectDeparture } = useTourBooking();

  if (departures.length === 0) {
    return (
      <div data-sharp className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-xl font-semibold text-dark">Müsait Tarihler</h2>
        <p className="mt-2 text-base text-muted">
          Bu tur için şu anda müsait bir kalkış tarihi bulunmuyor. Yeni tarihler eklendiğinde burada
          listelenecektir.
        </p>
      </div>
    );
  }

  return (
    <div data-sharp>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-semibold text-dark">Müsait Tarihler</h2>
        <p className="text-sm text-muted">Tarih seçerek fiyatı ve toplam tutarı görün</p>
      </div>

      <div role="radiogroup" aria-label="Kalkış tarihi" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {departures.map((departure) => {
          const start = new Date(departure.startDate);
          const bookable = isDepartureBookable(departure);
          const isCancelled = departure.status === "cancelled";
          const isSelected = selected?.id === departure.id;
          const isLow = bookable && departure.remainingCapacity <= LOW_CAPACITY_THRESHOLD;

          return (
            <button
              key={departure.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={!bookable}
              onClick={() => selectDeparture(departure.id)}
              className={cn(
                "group relative flex flex-col overflow-hidden border-2 bg-white p-5 text-left transition-all duration-200",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                bookable ? "hover:-translate-y-0.5 hover:shadow-card" : "cursor-not-allowed bg-surface opacity-60",
                isSelected ? "shadow-card" : "border-border"
              )}
              style={{
                borderRadius: "var(--radius-card)",
                borderColor: isSelected ? "var(--agency-primary)" : undefined,
                outlineColor: "var(--agency-primary)",
                backgroundColor: isSelected ? "color-mix(in srgb, var(--agency-primary) 5%, white)" : undefined,
              }}
            >
              {isSelected ? (
                <span
                  className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: "var(--agency-primary)" }}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              ) : null}

              <div className="flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl leading-none text-white"
                  style={{ backgroundColor: bookable ? "var(--agency-secondary)" : "#98a2b3" }}
                >
                  <span className="text-2xl font-bold">{DAY.format(start)}</span>
                  <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide opacity-85">{MONTH.format(start)}</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold capitalize text-dark">{WEEKDAY.format(start)}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {rangeLabel(departure)} {YEAR.format(start)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-border pt-4">
                <div>
                  <p className="text-xs text-muted">Yetişkin / kişi başı</p>
                  <p className="text-xl font-bold" style={{ color: bookable ? "var(--agency-primary)" : undefined }}>
                    {formatCurrency(departure.adultPrice, currency)}
                  </p>
                </div>
                {isCancelled ? (
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">İptal Edildi</span>
                ) : !bookable ? (
                  <span className="rounded-full bg-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700">Kontenjan Doldu</span>
                ) : isLow ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
                    <Users className="h-3 w-3" />
                    Son {departure.remainingCapacity} yer
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Users className="h-3.5 w-3.5" />
                    {departure.remainingCapacity} yer müsait
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
