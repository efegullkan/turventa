import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, MapPin, Tag } from "lucide-react";
import type { TourDTO, TourDisplayDiscountDTO, WebsiteTheme } from "@turventa/shared";
import { formatCurrency, formatTourDuration } from "@/lib/utils";
import { RatingChip } from "./star-rating";

interface TourCardProps {
  agencySlug: string;
  tour: TourDTO;
  theme?: WebsiteTheme;
  /** Resolved server-side, once, for every tour on the page in a single
   * batched call — never fetched per-card (see lib/public-site.ts
   * getTourDiscounts). Undefined/absent simply means no active discount. */
  discount?: TourDisplayDiscountDTO;
}

function discountLabel(discount: TourDisplayDiscountDTO): string {
  const amount = discount.discountType === "percentage" ? `%${discount.discountValue}` : formatCurrency(discount.discountValue);
  return discount.requiresCode ? `Kodla ${amount} indirim` : `${amount} indirim`;
}

function DiscountBadge({ discount, className }: { discount: TourDisplayDiscountDTO; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm ${className ?? ""}`}
    >
      <Tag className="h-3 w-3" />
      {discountLabel(discount)}
    </span>
  );
}

/** A client-side *estimate* for card display only — the real, binding price
 * is always recomputed server-side at booking time from the selected
 * departure. Only computed (and only struck through) when the discount is
 * guaranteed (no code required); a code-required discount shows as a label
 * only, per the "don't imply a discount that isn't certain yet" rule. */
function computeDisplayPrice(tour: TourDTO, discount?: TourDisplayDiscountDTO): number | null {
  if (!discount || discount.requiresCode) return null;
  let rawDiscount = discount.discountType === "percentage" ? (tour.pricePerPerson * discount.discountValue) / 100 : discount.discountValue;
  if (discount.maxDiscountAmount !== null) rawDiscount = Math.min(rawDiscount, discount.maxDiscountAmount);
  return Math.max(0, Math.round((tour.pricePerPerson - rawDiscount) * 100) / 100);
}

/** Renders one of three genuinely distinct card compositions depending on
 * the agency's chosen design direction, not just a recolored copy of the
 * same markup — see hero-section.tsx for the same per-direction pattern. */
export function TourCard({ agencySlug, tour, theme, discount }: TourCardProps) {
  const direction = theme?.designDirection ?? "modern_travel";
  const href = `/agency/${agencySlug}/turlar/${tour.slug}`;
  const discountedPrice = computeDisplayPrice(tour, discount);

  if (direction === "premium_travel") {
    return (
      <Link href={href} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden">
          {tour.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tour.coverImageUrl}
              alt={tour.name}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(160deg, var(--agency-secondary), var(--agency-primary))" }}
            />
          )}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "linear-gradient(to top, rgba(16,24,40,0.85) 0%, rgba(16,24,40,0.05) 45%)" }}
          />
          <span className="absolute left-4 top-4 border border-white/50 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-white">
            {tour.category}
          </span>
          {discount ? <DiscountBadge discount={discount} className="absolute right-4 top-4" /> : null}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-white/75">
                <MapPin className="h-3 w-3" />
                {tour.location} · {formatTourDuration(tour.durationDays, tour.durationNights)}
              </p>
              <RatingChip average={tour.ratingAverage} count={tour.ratingCount} tone="dark" className="shrink-0 text-xs" />
            </div>
            <h3 className="mt-1.5 font-display text-xl italic leading-snug text-white sm:text-2xl">{tour.name}</h3>
            <div className="mt-3 flex items-center justify-between border-t border-white/20 pt-3">
              <p className="flex items-baseline gap-1.5 text-sm text-white/90">
                {discountedPrice !== null ? (
                  <>
                    <span className="text-white/50 line-through">{formatCurrency(tour.pricePerPerson, tour.currency)}</span>
                    <span className="font-semibold text-white">{formatCurrency(discountedPrice, tour.currency)}</span>
                  </>
                ) : (
                  formatCurrency(tour.pricePerPerson, tour.currency)
                )}
              </p>
              <span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-white">
                Keşfet
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <Link
        href={href}
        className="group block overflow-hidden border-2 bg-white transition-all hover:-translate-y-1 hover:shadow-lifted"
        style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 25%, white)", borderRadius: "var(--radius-card)" }}
      >
        <div className="relative aspect-[16/10] overflow-hidden">
          {tour.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tour.coverImageUrl}
              alt={tour.name}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(135deg, var(--agency-primary), var(--agency-secondary))" }}
            />
          )}
          <span
            className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm"
            style={{ backgroundColor: "var(--agency-primary)" }}
          >
            {tour.category}
          </span>
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-dark/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <Clock className="h-3 w-3" />
            {tour.durationNights > 0 ? `${tour.durationDays}G${tour.durationNights}G` : `${tour.durationDays}G`}
          </span>
          {discount ? <DiscountBadge discount={discount} className="absolute bottom-3 left-3" /> : null}
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-xs font-medium text-muted">
              <MapPin className="h-3.5 w-3.5" />
              {tour.location}
            </span>
            <RatingChip average={tour.ratingAverage} count={tour.ratingCount} className="shrink-0 text-xs" />
          </div>
          <h3 className="mt-1 line-clamp-1 text-base font-extrabold leading-snug text-dark">{tour.name}</h3>

          <div className="mt-3 flex items-center justify-between">
            <p className="flex items-baseline gap-1.5">
              {discountedPrice !== null ? (
                <>
                  <span className="text-sm text-muted line-through">{formatCurrency(tour.pricePerPerson, tour.currency)}</span>
                  <span className="text-lg font-extrabold" style={{ color: "var(--agency-primary)" }}>
                    {formatCurrency(discountedPrice, tour.currency)}
                  </span>
                </>
              ) : (
                <span className="text-lg font-extrabold" style={{ color: "var(--agency-primary)" }}>
                  {formatCurrency(tour.pricePerPerson, tour.currency)}
                </span>
              )}
            </p>
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform group-hover:scale-110"
              style={{ backgroundColor: "var(--agency-primary)" }}
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // modern_travel (default) — the "framed photo" card: the image sits inset
  // with its own rounded corners inside a padded white card, with the
  // category pill floating half on the photo / half on the white below it.
  return (
    <Link
      href={href}
      className="group block overflow-visible border border-border bg-white p-2.5 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lifted-lg"
      style={{ borderRadius: "var(--radius-card)" }}
    >
      <div className="relative aspect-[4/3] overflow-hidden" style={{ borderRadius: "calc(var(--radius-card) - 6px)" }}>
        {tour.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tour.coverImageUrl}
            alt={tour.name}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }}
          />
        )}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-14"
          style={{ background: "linear-gradient(to top, rgba(16,24,40,0.35), rgba(16,24,40,0))" }}
        />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-dark shadow-sm">
          <Clock className="h-3.5 w-3.5" />
          {formatTourDuration(tour.durationDays, tour.durationNights)}
        </span>
        {discount ? <DiscountBadge discount={discount} className="absolute left-2.5 top-2.5" /> : null}
      </div>

      <div className="relative -mt-4 px-2">
        <span
          className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-md"
          style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 88%, black 8%)" }}
        >
          {tour.category}
        </span>
      </div>

      <div className="px-2.5 pb-2 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="h-4 w-4" />
            {tour.location}
          </span>
          <RatingChip average={tour.ratingAverage} count={tour.ratingCount} className="shrink-0" />
        </div>
        <h3 className="mt-2 line-clamp-2 min-h-[3.25rem] font-sans text-lg font-semibold leading-snug text-dark">
          {tour.name}
        </h3>

        <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted">Kişi başı</p>
            {discountedPrice !== null ? (
              <p className="flex items-baseline gap-1.5">
                <span className="text-sm text-muted line-through">{formatCurrency(tour.pricePerPerson, tour.currency)}</span>
                <span className="text-2xl font-bold tracking-tight" style={{ color: "var(--agency-primary)" }}>
                  {formatCurrency(discountedPrice, tour.currency)}
                </span>
              </p>
            ) : (
              <p className="text-2xl font-bold tracking-tight" style={{ color: "var(--agency-primary)" }}>
                {formatCurrency(tour.pricePerPerson, tour.currency)}
              </p>
            )}
          </div>
          <span
            className="flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform group-hover:scale-105"
            style={{ backgroundColor: "var(--agency-primary)" }}
          >
            İncele
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
