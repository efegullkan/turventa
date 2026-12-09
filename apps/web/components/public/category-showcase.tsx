import Link from "next/link";
import { ArrowRight, Landmark, MapPin, Mountain, Ship, Footprints } from "lucide-react";
import type { CategoriesSectionConfig, TourDTO, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";

const CATEGORY_ICONS: Record<string, typeof Mountain> = {
  "Doğa & Macera": Mountain,
  "Deniz & Tekne": Ship,
  Trekking: Footprints,
  "Şehir Turu": Landmark,
  "Kültür & Tarih": Landmark,
};

interface CategoryShowcaseProps {
  agencySlug: string;
  tours: TourDTO[];
  config: CategoriesSectionConfig;
  theme: WebsiteTheme;
}

export function CategoryShowcase({ agencySlug, tours, config, theme }: CategoryShowcaseProps) {
  const counts = new Map<string, number>();
  for (const tour of tours) {
    counts.set(tour.category, (counts.get(tour.category) ?? 0) + 1);
  }
  const categories = Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  if (categories.length === 0) return null;

  const direction = theme.designDirection;

  if (direction === "premium_travel") {
    return (
      <section className={sectionSpacing(theme)}>
        <div className="container">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--agency-primary)" }}>
              Kategoriler
            </span>
            <h2 className="mt-3 font-display text-3xl italic tracking-tight sm:text-4xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Kategoriye Göre Keşfedin"}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-2 border-t border-dark/10 sm:grid-cols-5">
            {categories.map(({ category, count }, index) => (
              <Link
                key={category}
                href={`/agency/${agencySlug}/turlar?kategori=${encodeURIComponent(category)}`}
                className={`group flex flex-col gap-1 border-b border-dark/10 py-6 pr-4 transition-opacity hover:opacity-60 sm:border-r ${index % 5 === 4 ? "sm:border-r-0" : ""}`}
              >
                <p className="text-sm font-medium text-dark">{category}</p>
                <p className="text-xs text-muted">{count} tur</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <section className={sectionSpacing(theme)}>
        <div className="container">
          <div className="max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--agency-primary)" }}>
              Kategoriler
            </span>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Kategoriye Göre Keşfedin"}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map(({ category, count }) => {
              const Icon = CATEGORY_ICONS[category] ?? MapPin;
              return (
                <Link
                  key={category}
                  href={`/agency/${agencySlug}/turlar?kategori=${encodeURIComponent(category)}`}
                  className="group flex flex-col items-center gap-3 border-2 bg-white p-6 text-center transition-all hover:-translate-y-1 hover:shadow-lifted"
                  style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 25%, white)", borderRadius: "var(--radius-card)" }}
                >
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform group-hover:scale-110"
                    style={{ backgroundColor: "var(--agency-primary)" }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-dark">{category}</p>
                    <p className="mt-0.5 text-xs text-muted">{count} tur</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // modern_travel (default) — wide icon list cards (deliberately unlike the
  // photo tiles of the destinations section above it).
  return (
    <section className={sectionSpacing(theme)} style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 4%, white)" }}>
      <div className="container">
        <div className="max-w-2xl">
          <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
            Kategoriler
          </span>
          <h2
            className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
          >
            {config.heading || "Kategoriye Göre Keşfedin"}
          </h2>
          <p className="mt-3 text-base text-muted sm:text-lg">Size uygun tatil tarzını seçin, o türdeki tüm turları görün.</p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {categories.map(({ category, count }, index) => {
            const Icon = CATEGORY_ICONS[category] ?? MapPin;
            return (
              <Reveal key={category} delay={index * 90} className="h-full">
              <Link
                href={`/agency/${agencySlug}/turlar?kategori=${encodeURIComponent(category)}`}
                className="group flex h-full items-center gap-5 border border-border bg-white p-5 shadow-subtle transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-6"
                style={{ borderRadius: "var(--radius-card)" }}
              >
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)",
                    color: "var(--agency-primary)",
                  }}
                >
                  <Icon className="h-7 w-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-semibold text-dark">{category}</p>
                  <p className="mt-0.5 text-sm text-muted">{count} tur</p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1" style={{ color: "var(--agency-primary)" }} />
              </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
