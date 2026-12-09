import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturedToursSectionConfig, TourDisplayDiscountDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";
import { TourGrid } from "./tour-grid";
import { FeaturedToursTabs } from "./featured-tours-tabs";

interface FeaturedToursProps {
  agencySlug: string;
  tours: TourDTO[];
  config: FeaturedToursSectionConfig;
  theme: WebsiteTheme;
  discounts?: Record<string, TourDisplayDiscountDTO>;
}

export function FeaturedTours({ agencySlug, tours, config, theme, discounts }: FeaturedToursProps) {
  if (tours.length === 0) return null;

  const selected =
    config.tourIds.length > 0
      ? (config.tourIds.map((id) => tours.find((t) => t.id === id)).filter(Boolean) as TourDTO[])
      : tours.slice(0, (config.limit || 3) <= 3 && theme.designDirection === "modern_travel" ? 6 : config.limit || 3);

  if (selected.length === 0) return null;

  const direction = theme.designDirection;
  const eyebrow = direction === "adventure_discovery" ? "Bir Sonraki Maceran" : "Seçkin Rotalar";
  const headingClass =
    direction === "premium_travel"
      ? "mt-3 font-display text-3xl italic tracking-tight sm:text-4xl"
      : direction === "adventure_discovery"
        ? "mt-2 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl"
        : "mt-3 text-3xl font-semibold tracking-tight sm:text-4xl";
  const eyebrowClass =
    direction === "modern_travel"
      ? "text-sm font-semibold uppercase tracking-[0.16em]"
      : "text-xs font-semibold uppercase tracking-wider";

  return (
    <section className={sectionSpacing(theme)}>
      <div className="container">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span
              className={eyebrowClass}
              style={{ color: "var(--agency-primary)" }}
            >
              {eyebrow}
            </span>
            <h2 className={headingClass} style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}>
              {config.heading || "Öne Çıkan Turlar"}
            </h2>
          </div>
          {tours.length > selected.length ? (
            <Link
              href={`/agency/${agencySlug}/turlar`}
              className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--agency-primary)" }}
            >
              Tüm Turları Gör
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : config.subheading ? (
            <p className="max-w-sm text-sm text-muted sm:text-base">{config.subheading}</p>
          ) : null}
        </div>
        <div className="mt-10">
          {theme.designDirection === "modern_travel" &&
          selected.length >= 4 &&
          new Set(selected.map((tour) => tour.category)).size >= 2 ? (
            <FeaturedToursTabs agencySlug={agencySlug} tours={selected} theme={theme} discounts={discounts} />
          ) : (
            <TourGrid agencySlug={agencySlug} tours={selected} theme={theme} discounts={discounts} />
          )}
        </div>
      </div>
    </section>
  );
}
