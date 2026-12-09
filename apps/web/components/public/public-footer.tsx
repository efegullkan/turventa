import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { AgencyDTO, TourDTO, WebsiteNavItemDTO, WebsiteTheme } from "@turventa/shared";
import { AgencyLogo } from "./agency-logo";
import { SocialLinks } from "./social-links";
import { Reveal } from "./motion";
import { CookiePreferencesLink } from "./cookie-preferences-link";
import { toWhatsAppDigits } from "@/lib/utils";
import { getSiteUrl } from "@/lib/site-url";

interface PublicFooterProps {
  agency: AgencyDTO;
  navItems?: WebsiteNavItemDTO[];
  logoUrl?: string | null;
  theme?: WebsiteTheme;
  popularTours?: TourDTO[];
  /** Plans that include "remove branding" switch this off. */
  showTurventaCredit?: boolean;
}

export function PublicFooter({ agency, navItems: configuredNavItems = [], logoUrl, theme, popularTours = [], showTurventaCredit = true }: PublicFooterProps) {
  const base = `/agency/${agency.slug}`;
  // Every agency site carries a visible "made with Turventa" line that leads
  // visitors back to us; the utm tags tell us which site sent them.
  const turventaUrl = `${getSiteUrl()}/?utm_source=agency-site&utm_medium=footer&utm_campaign=powered-by&ref=${encodeURIComponent(agency.slug)}`;
  const direction = theme?.designDirection ?? "modern_travel";
  const labelClass =
    direction === "premium_travel"
      ? "text-xs font-semibold uppercase tracking-[0.2em] text-white"
      : direction === "adventure_discovery"
        ? "text-sm font-extrabold uppercase tracking-wide text-white"
        : "text-sm font-semibold text-white";
  const visibleConfigured = configuredNavItems.filter((item) => item.isVisible);
  const navItems =
    visibleConfigured.length > 0
      ? visibleConfigured.map((item) => ({
          href: item.kind === "external" ? item.target : `${base}${item.target}`,
          label: item.label,
          external: item.kind === "external",
        }))
      : [
          { href: `${base}/turlar`, label: "Turlar", external: false },
          { href: `${base}/blog`, label: "Blog", external: false },
          { href: `${base}/hakkimizda`, label: "Hakkımızda", external: false },
          { href: `${base}/iletisim`, label: "İletişim", external: false },
        ];

  const waDigits = agency.phone ? toWhatsAppDigits(agency.phone) : null;

  return (
    <footer data-print-hide className="mt-24 bg-dark sm:mt-28">
      {/* closing call to action — only uses contact details the agency really has */}
      <div data-sharp className="container relative z-10 -mt-20 sm:-mt-24">
        <Reveal>
          <div
            className="relative overflow-hidden px-6 py-8 text-white shadow-lifted-lg sm:px-10 sm:py-10"
            style={{
              borderRadius: "var(--radius-card)",
              background: "linear-gradient(120deg, var(--agency-primary), color-mix(in srgb, var(--agency-secondary) 85%, var(--agency-primary)))",
            }}
          >
            <div aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold leading-tight sm:text-3xl" style={{ fontFamily: "var(--font-heading-active)" }}>
                  Hayalinizdeki tatili birlikte planlayalım
                </h2>
                <p className="mt-2 text-sm text-white/80 sm:text-base">
                  Sorularınız için bize ulaşın ya da turlarımıza göz atıp hemen rezervasyon talebi oluşturun.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`${base}/turlar`}
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-dark shadow-lifted transition-transform hover:scale-[1.03]"
                >
                  Turları İncele
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                {waDigits ? (
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                ) : agency.phone ? (
                  <a
                    href={`tel:${agency.phone}`}
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-white/40 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <Phone className="h-4 w-4" />
                    {agency.phone}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <div className="container grid grid-cols-1 gap-12 pb-16 pt-16 sm:pb-20 md:grid-cols-12 md:gap-10">
        <div className="md:col-span-4">
          <AgencyLogo agency={agency} logoUrl={logoUrl} light />
          {agency.description ? (
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">{agency.description}</p>
          ) : null}
          <SocialLinks agency={agency} light className="mt-6" />
        </div>

        <div className="space-y-3.5 text-base text-white/75 md:order-4 md:col-span-3">
          <p className={labelClass}>İletişim</p>
          {agency.phone ? (
            <a href={`tel:${agency.phone}`} className="flex items-center gap-3 transition-colors hover:text-white">
              <Phone className="h-4 w-4 shrink-0" />
              {agency.phone}
            </a>
          ) : null}
          {agency.email ? (
            <a href={`mailto:${agency.email}`} className="flex items-center gap-3 break-all transition-colors hover:text-white">
              <Mail className="h-4 w-4 shrink-0" />
              {agency.email}
            </a>
          ) : null}
          {agency.address ? (
            <p className="flex items-start gap-3">
              <MapPin className="mt-1 h-4 w-4 shrink-0" />
              <span>{agency.address}</span>
            </p>
          ) : null}
        </div>

        {popularTours.length > 0 ? (
          <div className="space-y-3.5 md:order-3 md:col-span-3">
            <p className={labelClass}>Popüler Turlar</p>
            <div className="flex flex-col gap-3 text-base text-white/75">
              {popularTours.map((tour) => (
                <Link key={tour.id} href={`${base}/turlar/${tour.slug}`} className="group flex items-start gap-2 transition-colors hover:text-white">
                  <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                  <span className="-ml-5 transition-all duration-300 group-hover:ml-0">{tour.name}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-3.5 md:order-2 md:col-span-2">
          <p className={labelClass}>Hızlı Bağlantılar</p>
          <div className="flex flex-col gap-3 text-base text-white/75">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noreferrer" : undefined}
                className="transition-colors hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-6">
        <div className="container flex flex-col items-center justify-between gap-3 text-sm text-white/55 md:flex-row">
          <p>
            © {new Date().getFullYear()} {agency.name}. Tüm hakları saklıdır.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 md:pr-44">
            <Link href={`${base}/kampanyalar`} className="transition-colors hover:text-white">
              Kampanyalar
            </Link>
            <Link href={`${base}/rezervasyon`} className="transition-colors hover:text-white">
              Rezervasyon Sorgula
            </Link>
            <Link href={`${base}/giris`} className="transition-colors hover:text-white">
              Hesabım
            </Link>
            <Link href={`${base}/gizlilik`} className="transition-colors hover:text-white">
              Gizlilik ve KVKK
            </Link>
            <CookiePreferencesLink className="transition-colors hover:text-white" />
          </div>
        </div>
      </div>

      {showTurventaCredit ? (
      <div data-print-hide className="border-t border-white/10 bg-black/25 py-4">
        <div className="container flex flex-col items-center justify-center gap-x-3 gap-y-1.5 text-sm sm:flex-row">
          <a
            href={turventaUrl}
            target="_blank"
            rel="noopener"
            className="group inline-flex items-center gap-2 text-white/75 transition-colors hover:text-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/turventa-icon.png" alt="" className="h-5 w-5 rounded-[5px] object-contain" />
            <span>
              <strong className="font-semibold text-white">Turventa</strong> ile oluşturuldu
            </span>
          </a>
          <span aria-hidden className="hidden text-white/25 sm:inline">
            ·
          </span>
          <a href={turventaUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-white/55 transition-colors hover:text-white">
            Siz de acente siteniz için ücretsiz deneyin
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
      ) : null}
    </footer>
  );
}
