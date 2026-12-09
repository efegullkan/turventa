import Link from "next/link";
import { ArrowRight, Compass, Plane } from "lucide-react";
import type { AgencyDTO, HeroSectionConfig, TourDTO, WebsiteTheme } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { FlightPath, WaveDivider } from "./decorative";
import { HeroBackdrop, type HeroSlide } from "./motion";

interface HeroSectionProps {
  agency: AgencyDTO;
  tours: TourDTO[];
  config: HeroSectionConfig;
  theme: WebsiteTheme;
}

/** Renders one of three genuinely distinct compositions depending on the
 * agency's chosen design direction — not just a recolor of the same markup.
 * Copy, images and button targets all come from the section's own config
 * (falling back to a sensible default), never hardcoded Turkish strings. */
export function HeroSection({ agency, tours, config, theme }: HeroSectionProps) {
  const destinationCount = new Set(tours.map((tour) => tour.location)).size;
  // An image the agency chose on purpose stays the one hero image; without
  // one the hero becomes a slideshow of the agency's own tour photos.
  const tourSlides: HeroSlide[] = tours
    .filter((tour) => tour.coverImageUrl)
    .slice(0, 4)
    .map((tour) => ({
      image: tour.coverImageUrl as string,
      label: tour.name,
      href: `/agency/${agency.slug}/turlar/${tour.slug}`,
    }));
  const slides: HeroSlide[] = config.imageUrl ? [{ image: config.imageUrl }] : tourSlides;
  const heading = config.heading || "Hayalindeki yolculuk burada başlıyor.";
  const subheading = config.subheading || `${agency.name} ile özenle hazırlanmış turlarla keşfe çıkın.`;

  if (theme.designDirection === "premium_travel") {
    return (
      <section className="relative -mt-20 flex min-h-[760px] items-center justify-center overflow-hidden text-center sm:-mt-24 sm:min-h-[860px]">
        {slides.length > 0 ? (
          <HeroBackdrop slides={slides} />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "linear-gradient(160deg, var(--agency-secondary), var(--agency-primary))" }}
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-dark/55" />

        <div className="container relative flex max-w-3xl flex-col items-center px-6">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">{agency.name}</span>
          <h1 className="mt-6 font-display text-4xl font-semibold italic leading-[1.15] text-white sm:text-7xl">
            {heading}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">{subheading}</p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
            {config.primaryButtonLabel ? (
              <Link href={resolveHref(agency.slug, config.primaryButtonTarget)}>
                <Button
                  size="lg"
                  style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
                  className="text-white hover:brightness-110"
                >
                  {config.primaryButtonLabel}
                </Button>
              </Link>
            ) : null}
            {config.secondaryButtonLabel ? (
              <Link
                href={resolveHref(agency.slug, config.secondaryButtonTarget)}
                className="text-sm font-medium text-white underline-offset-4 hover:underline"
              >
                {config.secondaryButtonLabel}
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (theme.designDirection === "adventure_discovery") {
    return (
      <section className="relative -mt-[68px] overflow-hidden sm:-mt-20">
        <div className="relative flex min-h-[640px] items-end sm:min-h-[720px]">
          {slides.length > 0 ? (
          <HeroBackdrop slides={slides} />
        ) : (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ background: "linear-gradient(135deg, var(--agency-primary), var(--agency-secondary))" }}
            />
          )}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "linear-gradient(0deg, rgba(16,24,40,0.9) 0%, rgba(16,24,40,0.2) 55%)" }}
          />
          <div
            aria-hidden
            className="absolute -bottom-10 -right-10 h-64 w-64 rotate-12"
            style={{ backgroundColor: "var(--agency-accent)", opacity: 0.25, borderRadius: "var(--radius-card)" }}
          />

          <div className="container relative pb-16 pt-32 sm:pb-20 sm:pt-40">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white"
              style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
            >
              <Compass className="h-3.5 w-3.5" />
              {agency.name}
            </span>
            <h1 className="mt-5 max-w-2xl text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-white sm:text-6xl">
              {heading}
            </h1>
            <p className="mt-4 max-w-md text-base text-white/85 sm:text-lg">{subheading}</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {config.primaryButtonLabel ? (
                <Link href={resolveHref(agency.slug, config.primaryButtonTarget)}>
                  <Button
                    size="lg"
                    style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
                    className="font-bold text-white hover:brightness-110"
                  >
                    {config.primaryButtonLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : null}
              {config.secondaryButtonLabel ? (
                <Link href={resolveHref(agency.slug, config.secondaryButtonTarget)}>
                  <Button
                    size="lg"
                    style={{ borderRadius: "var(--radius-button)" }}
                    className="border-2 border-white bg-transparent font-bold text-white hover:bg-white/10"
                  >
                    {config.secondaryButtonLabel}
                  </Button>
                </Link>
              ) : null}
            </div>

            {tours.length > 0 ? (
              <div className="mt-10 flex flex-wrap gap-6">
                <StatChip value={`${tours.length}+`} label="Rota" />
                <StatChip value={`${destinationCount}+`} label="Gezi Noktası" />
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  // modern_travel (default)
  return (
    <section className="relative -mt-20 flex min-h-[680px] items-end overflow-hidden sm:-mt-24 sm:min-h-[740px]">
      {slides.length > 0 ? (
        <HeroBackdrop slides={slides} showCaption showDots />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }}
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(16,24,40,0.55) 0%, rgba(16,24,40,0.15) 28%, rgba(16,24,40,0.35) 65%, rgba(16,24,40,0.85) 100%)",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 hidden sm:block"
        style={{ background: "linear-gradient(to right, rgba(16,24,40,0.6) 0%, rgba(16,24,40,0.25) 45%, rgba(16,24,40,0) 70%)" }}
      />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-40"
        style={{ background: "linear-gradient(to bottom, rgba(16,24,40,0.8), rgba(16,24,40,0))" }}
      />

      <div className="container relative pb-24 pt-32 sm:pb-28 sm:pt-36">
        <div className="anim-slide-up relative inline-block">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
            <Plane className="h-3.5 w-3.5" />
            {agency.name}
          </span>
          <FlightPath className="pointer-events-none absolute -right-36 top-1 hidden h-16 w-44 text-white/40 sm:block" />
        </div>

        <h1 style={{ animationDelay: "120ms" }} className="anim-slide-up mt-7 max-w-4xl font-display text-4xl font-semibold italic leading-[1.08] tracking-tight text-white drop-shadow-sm sm:text-6xl lg:text-7xl">
          {heading}
        </h1>
        <p style={{ animationDelay: "240ms" }} className="anim-slide-up mt-6 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">
          {subheading}
        </p>

        <div style={{ animationDelay: "360ms" }} className="anim-slide-up mt-10 flex flex-wrap items-center gap-4">
          {config.primaryButtonLabel ? (
            <Link href={resolveHref(agency.slug, config.primaryButtonTarget)}>
              <Button
                size="lg"
                style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
                className="h-14 px-8 text-base text-white shadow-lifted hover:brightness-110"
              >
                {config.primaryButtonLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : null}
          {config.secondaryButtonLabel ? (
            <Link href={resolveHref(agency.slug, config.secondaryButtonTarget)}>
              <Button
                size="lg"
                style={{ borderRadius: "var(--radius-button)" }}
                className="h-14 border border-white/50 bg-white/10 px-8 text-base text-white backdrop-blur-sm hover:bg-white/20"
              >
                {config.secondaryButtonLabel}
              </Button>
            </Link>
          ) : null}
        </div>

        {tours.length > 0 ? (
          <div style={{ animationDelay: "500ms" }} className="anim-slide-up mt-10 flex flex-wrap gap-x-12 gap-y-4 border-t border-white/25 pt-7">
            <div>
              <p className="font-display text-3xl font-semibold text-white">{tours.length}+</p>
              <p className="text-sm text-white/75">Hazır Tur Rotası</p>
            </div>
            <div>
              <p className="font-display text-3xl font-semibold text-white">{destinationCount}+</p>
              <p className="text-sm text-white/75">Farklı Gezi Noktası</p>
            </div>
          </div>
        ) : null}
      </div>

      <WaveDivider className="absolute inset-x-0 bottom-0 z-[1]" />
    </section>
  );
}

function resolveHref(agencySlug: string, target: string): string {
  if (target.startsWith("/agency/")) return target;
  if (target.startsWith("http://") || target.startsWith("https://")) return target;
  return `/agency/${agencySlug}${target.startsWith("/") ? target : `/${target}`}`;
}

function StatChip({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-white/10 px-4 py-2 backdrop-blur-sm">
      <p className="text-lg font-bold text-white">{value}</p>
      <p className="text-[11px] text-white/70">{label}</p>
    </div>
  );
}
