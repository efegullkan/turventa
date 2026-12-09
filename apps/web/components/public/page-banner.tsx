import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { WebsiteTheme } from "@turventa/shared";
import { DotGridPattern } from "./decorative";

export interface Crumb {
  label: string;
  href?: string;
}

function Crumbs({ crumbs }: { crumbs?: Crumb[] }) {
  if (!crumbs || crumbs.length === 0) return null;
  return (
    <nav aria-label="Sayfa yolu" className="anim-slide-up mb-4 flex flex-wrap items-center gap-1.5 text-sm text-white/75">
      {crumbs.map((crumb, index) => (
        <span key={crumb.label} className="flex items-center gap-1.5">
          {crumb.href ? (
            <Link href={crumb.href} className="transition-colors hover:text-white">
              {crumb.label}
            </Link>
          ) : (
            <span className="font-medium text-white">{crumb.label}</span>
          )}
          {index < crumbs.length - 1 ? <ChevronRight className="h-3.5 w-3.5 opacity-70" /> : null}
        </span>
      ))}
    </nav>
  );
}

interface PageBannerProps {
  crumbs?: Crumb[];
  title: string;
  subtitle?: string;
  image?: string | null;
  theme?: WebsiteTheme;
}

export function PageBanner({ title, subtitle, image, theme, crumbs }: PageBannerProps) {
  const direction = theme?.designDirection ?? "modern_travel";

  if (image) {
    const heightClass =
      direction === "premium_travel" ? "h-80 sm:h-[26rem]" : direction === "adventure_discovery" ? "h-56 sm:h-72" : "h-64 sm:h-80";
    const titleClass =
      direction === "premium_travel"
        ? "font-display text-4xl italic tracking-tight text-white sm:text-5xl"
        : direction === "adventure_discovery"
          ? "text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl"
          : "font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl";

    return (
      <section className={`relative flex items-end overflow-hidden ${heightClass}`}>
        {direction === "adventure_discovery" ? (
          <div aria-hidden className="absolute inset-x-0 top-0 h-2" style={{ backgroundColor: "var(--agency-primary)" }} />
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="anim-kenburns absolute inset-0 h-full w-full object-cover" />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(16,24,40,0.45) 0%, rgba(16,24,40,0.2) 35%, rgba(16,24,40,0.8) 100%)",
          }}
        />
        <div className="container relative pb-12">
          <Crumbs crumbs={crumbs} />
          <h1 className={`anim-slide-up ${titleClass}`}>{title}</h1>
          {subtitle ? (
            <p className="anim-slide-up mt-2 text-sm text-white/80 sm:text-base" style={{ animationDelay: "140ms" }}>
              {subtitle}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  const titleClass =
    direction === "premium_travel"
      ? "font-display text-4xl italic tracking-tight text-white sm:text-5xl"
      : direction === "adventure_discovery"
        ? "text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl"
        : "font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl";
  const sectionPadding = direction === "premium_travel" ? "py-20 sm:py-28" : "py-14 sm:py-20";

  return (
    <section
      className={`relative overflow-hidden ${sectionPadding}`}
      style={{
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--agency-primary, #4f6bff) 92%, black 8%), var(--agency-secondary, #172554))",
      }}
    >
      <DotGridPattern id="banner-dots" className="text-white/[0.06]" />
      <div className="container relative">
        <Crumbs crumbs={crumbs} />
        <h1 className={`anim-slide-up ${titleClass}`}>{title}</h1>
        {subtitle ? (
          <p className="anim-slide-up mt-2 max-w-2xl text-sm text-white/80 sm:text-base" style={{ animationDelay: "140ms" }}>
            {subtitle}
          </p>
        ) : null}
      </div>
    </section>
  );
}
