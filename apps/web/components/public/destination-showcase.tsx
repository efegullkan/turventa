import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { DestinationsSectionConfig, TourDTO, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";

interface Destination {
  location: string;
  count: number;
  image: string | null;
}

interface DestinationShowcaseProps {
  agencySlug: string;
  tours: TourDTO[];
  config: DestinationsSectionConfig;
  theme: WebsiteTheme;
}

export function DestinationShowcase({ agencySlug, tours, config, theme }: DestinationShowcaseProps) {
  const byLocation = new Map<string, Destination>();
  for (const tour of tours) {
    const existing = byLocation.get(tour.location);
    if (existing) {
      existing.count += 1;
      existing.image = existing.image ?? tour.coverImageUrl;
    } else {
      byLocation.set(tour.location, { location: tour.location, count: 1, image: tour.coverImageUrl });
    }
  }

  const destinations = Array.from(byLocation.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  if (destinations.length < 2) return null;

  const direction = theme.designDirection;

  if (direction === "premium_travel") {
    return (
      <section className={sectionSpacing(theme)}>
        <div className="container">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--agency-primary)" }}>
              Nereye Gitsem?
            </span>
            <h2 className="mt-3 font-display text-3xl italic tracking-tight sm:text-4xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Popüler Gezi Noktaları"}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 sm:auto-rows-[260px] sm:grid-cols-4 sm:gap-4 lg:auto-rows-[300px]">
            {destinations.map((destination, index) => (
              <Link
                key={destination.location}
                href={`/agency/${agencySlug}/turlar?q=${encodeURIComponent(destination.location)}`}
                className={`group relative block overflow-hidden ${index === 0 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : "aspect-[4/5] sm:aspect-auto"}`}
              >
                {destination.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={destination.image}
                    alt={destination.location}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }}
                  />
                )}
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{ background: "linear-gradient(to top, rgba(16,24,40,0.75) 0%, rgba(16,24,40,0.05) 55%)" }}
                />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h3 className="font-display text-lg italic text-white">{destination.location}</h3>
                  <p className="mt-0.5 text-xs text-white/70">{destination.count} tur</p>
                </div>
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
              Nereye Gitsem?
            </span>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Popüler Gezi Noktaları"}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {destinations.map((destination) => (
              <Link
                key={destination.location}
                href={`/agency/${agencySlug}/turlar?q=${encodeURIComponent(destination.location)}`}
                className="group relative block overflow-hidden border-2 bg-white transition-all hover:-translate-y-1 hover:shadow-lifted"
                style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 25%, white)", borderRadius: "var(--radius-card)" }}
              >
                <div className="relative aspect-square overflow-hidden">
                  {destination.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={destination.image}
                      alt={destination.location}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div
                      className="absolute inset-0"
                      style={{ background: "linear-gradient(135deg, var(--agency-primary), var(--agency-secondary))" }}
                    />
                  )}
                  <span
                    className="absolute left-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-sm"
                    style={{ backgroundColor: "var(--agency-primary)" }}
                  >
                    {destination.count} tur
                  </span>
                </div>
                <div className="p-2.5 text-center">
                  <h3 className="truncate text-sm font-extrabold text-dark">{destination.location}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // modern_travel (default) — photo-led bento: with five destinations the
  // first becomes a large feature tile beside a 2×2 block of smaller ones.
  const isBento = destinations.length === 5;
  return (
    <section className={sectionSpacing(theme)}>
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
              Nereye Gitsem?
            </span>
            <h2
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
            >
              {config.heading || "Popüler Gezi Noktaları"}
            </h2>
            <p className="mt-3 text-base text-muted sm:text-lg">Acentemizin en çok tercih edilen rotalarını keşfedin.</p>
          </div>
          <Link
            href={`/agency/${agencySlug}/turlar`}
            className="inline-flex items-center gap-1.5 text-base font-semibold"
            style={{ color: "var(--agency-primary)" }}
          >
            Tüm Turlar <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div
          className={`mt-10 grid grid-cols-2 gap-4 sm:gap-5 ${
            isBento ? "lg:auto-rows-[260px] lg:grid-cols-4" : destinations.length >= 4 ? "sm:grid-cols-4" : destinations.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          {destinations.map((destination, index) => {
            const featured = isBento && index === 0;
            return (
              <Reveal
                key={destination.location}
                delay={index * 100}
                className={`relative overflow-hidden shadow-card transition-shadow duration-300 hover:shadow-lifted-lg ${
                  featured ? "col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto" : "aspect-[4/5] lg:aspect-auto"
                } ${isBento ? "" : "sm:aspect-[4/5]"}`}
                style={{ borderRadius: "var(--radius-card)" }}
              >
              <Link
                href={`/agency/${agencySlug}/turlar?q=${encodeURIComponent(destination.location)}`}
                className="group absolute inset-0 block"
              >
                {destination.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={destination.image}
                    alt={destination.location}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }}
                  />
                )}
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{ background: "linear-gradient(to top, rgba(10,16,32,0.82) 0%, rgba(10,16,32,0.2) 50%, rgba(10,16,32,0) 75%)" }}
                />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-dark shadow-sm">
                  {destination.count} tur
                </span>
                <span
                  className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-white opacity-0 shadow-sm transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                  style={{ backgroundColor: "var(--agency-primary)" }}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <h3 className={`flex items-center gap-2 font-semibold text-white ${featured ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"}`}>
                    <MapPin className={featured ? "h-5 w-5" : "h-4 w-4"} />
                    {destination.location}
                  </h3>
                </div>
              </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
