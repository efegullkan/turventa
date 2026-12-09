"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarClock, Copy, Tag } from "lucide-react";
import type { PublicCampaignCardDTO, WebsiteTheme } from "@turventa/shared";
import { track } from "@/lib/analytics";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { Countdown } from "./motion";

function discountAmount(campaign: PublicCampaignCardDTO): string {
  return campaign.discountType === "percentage" ? `%${campaign.discountValue}` : formatCurrency(campaign.discountValue);
}

/** Whole days until the campaign ends (0 = ends today). Computed after mount
 * only, so server and client markup never disagree on "now". */
function useDaysLeft(endAt: string): number | null {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    const diff = new Date(endAt).getTime() - Date.now();
    setDays(Math.max(0, Math.ceil(diff / 86_400_000)));
  }, [endAt]);
  return days;
}

interface CampaignsSectionProps {
  agencySlug: string;
  campaigns: PublicCampaignCardDTO[];
  theme: WebsiteTheme;
  /** The dedicated campaigns page already has its own page title. */
  hideHeading?: boolean;
  /** "grid" always lays campaigns out in a wrapping grid instead of a carousel. */
  layout?: "auto" | "grid";
  /** Also show each campaign's description and terms. */
  detailed?: boolean;
}

export function CampaignsSection({ agencySlug, campaigns, theme, hideHeading = false, layout = "auto", detailed = false }: CampaignsSectionProps) {
  const trackedRef = useRef(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Where the carousel is, as percentages of the track: drives the thin progress bar.
  const [scrollState, setScrollState] = useState({ thumbWidth: 100, thumbLeft: 0, atStart: true, atEnd: true });

  const updateScrollState = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const { scrollLeft, scrollWidth, clientWidth } = scroller;
    const maxScroll = Math.max(scrollWidth - clientWidth, 0);
    const thumbWidth = scrollWidth > 0 ? Math.min(100, (clientWidth / scrollWidth) * 100) : 100;
    setScrollState({
      thumbWidth,
      thumbLeft: maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - thumbWidth) : 0,
      atStart: scrollLeft <= 4,
      atEnd: scrollLeft >= maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    updateScrollState();
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [updateScrollState, campaigns.length, layout]);

  useEffect(() => {
    if (trackedRef.current || campaigns.length === 0) return;
    trackedRef.current = true;
    for (const campaign of campaigns) {
      track(agencySlug, "campaign_view", { campaignId: campaign.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agencySlug, campaigns.length]);

  if (campaigns.length === 0) return null;

  function scrollByPage(direction: 1 | -1) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: direction * scroller.clientWidth * 0.8, behavior: "smooth" });
  }

  const isCarousel = layout === "auto" && campaigns.length > 2;

  return (
    <section data-sharp className={cn(sectionSpacing(theme), "relative overflow-hidden")} style={{ backgroundColor: "var(--agency-secondary)" }}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: "var(--agency-primary)" }}
      />
      <div className="container relative">
        <div className={cn("flex items-end justify-between gap-6", hideHeading && "hidden")}>
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-white/70">
              <span className="h-px w-8 bg-white/50" />
              Fırsatları Kaçırmayın
            </span>
            <h2
              className={cn(
                "mt-3 text-3xl tracking-tight text-white sm:text-5xl",
                theme.designDirection === "adventure_discovery"
                  ? "font-extrabold uppercase"
                  : theme.designDirection === "premium_travel"
                    ? "font-display italic"
                    : "font-semibold"
              )}
              style={{ fontFamily: "var(--font-heading-active)" }}
            >
              Güncel Kampanyalar
            </h2>
            <p className="mt-3 text-base text-white/75 sm:text-lg">
              Sınırlı süreli avantajlarla hayalinizdeki tatile daha uygun fiyata ulaşın.
            </p>
          </div>

          {isCarousel ? (
            <div className="hidden shrink-0 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollByPage(-1)}
                disabled={scrollState.atStart}
                aria-label="Önceki kampanyalar"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white transition-all hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByPage(1)}
                disabled={scrollState.atEnd}
                aria-label="Sonraki kampanyalar"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white transition-all hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          ) : null}
        </div>

        {isCarousel ? (
          <>
            <div
              ref={scrollerRef}
              onScroll={updateScrollState}
              className="-mx-5 mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-5 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {campaigns.map((campaign) => (
                <CampaignPanel key={campaign.id} agencySlug={agencySlug} campaign={campaign} layout="tile" className="w-[86%] shrink-0 snap-start sm:w-[520px]" />
              ))}
            </div>

            <div className="mt-6 flex items-center gap-4">
              <button
                type="button"
                aria-label="Kampanyalarda gezin"
                onClick={(event) => {
                  const scroller = scrollerRef.current;
                  if (!scroller) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const ratio = (event.clientX - rect.left) / rect.width;
                  scroller.scrollTo({ left: ratio * (scroller.scrollWidth - scroller.clientWidth), behavior: "smooth" });
                }}
                className="group/track relative h-5 flex-1 cursor-pointer focus-visible:outline-none"
              >
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/20 transition-all group-hover/track:h-1.5" />
                <span
                  aria-hidden
                  className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white transition-[left,width,height] duration-200 ease-out group-hover/track:h-1.5"
                  style={{ width: `${scrollState.thumbWidth}%`, left: `${scrollState.thumbLeft}%` }}
                />
              </button>
              <span className="shrink-0 text-xs font-medium tabular-nums text-white/60">{campaigns.length} kampanya</span>
            </div>
          </>
        ) : (
          <div className={cn("grid gap-6", hideHeading ? "mt-0" : "mt-10", campaigns.length >= 2 && "lg:grid-cols-2")}>
            {campaigns.map((campaign) => (
              <CampaignPanel
                key={campaign.id}
                agencySlug={agencySlug}
                campaign={campaign}
                layout={campaigns.length === 1 ? "wide" : "tile"}
                detailed={detailed}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function CampaignPanel({
  agencySlug,
  campaign,
  layout,
  className,
  detailed = false,
}: {
  agencySlug: string;
  campaign: PublicCampaignCardDTO;
  layout: "wide" | "tile";
  className?: string;
  detailed?: boolean;
}) {
  const daysLeft = useDaysLeft(campaign.endAt);
  const singleTour = !campaign.appliesToAllTours && campaign.tours.length === 1 ? campaign.tours[0] : null;
  const href = singleTour ? `/agency/${agencySlug}/turlar/${singleTour.slug}` : `/agency/${agencySlug}/turlar`;
  const isWide = layout === "wide";

  function handleClick() {
    track(agencySlug, "campaign_click", { campaignId: campaign.id });
  }

  return (
    <article
      className={cn(
        "group relative flex overflow-hidden bg-dark text-white shadow-lifted-lg",
        isWide ? "min-h-[360px] sm:min-h-[400px]" : "min-h-[420px]",
        className
      )}
      style={{ borderRadius: "var(--radius-card)" }}
    >
      {campaign.bannerImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={campaign.bannerImageUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, var(--agency-primary), color-mix(in srgb, var(--agency-primary) 40%, black))" }}
        >
          <Tag className="absolute -right-6 -top-6 h-56 w-56 -rotate-12 text-white/10" />
        </div>
      )}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: isWide
            ? "linear-gradient(to right, rgba(10,16,32,0.88) 0%, rgba(10,16,32,0.6) 55%, rgba(10,16,32,0.2) 100%)"
            : "linear-gradient(to top, rgba(10,16,32,0.92) 0%, rgba(10,16,32,0.55) 55%, rgba(10,16,32,0.15) 100%)",
        }}
      />

      <div className={cn("relative flex w-full flex-col justify-between gap-8 p-6 sm:p-9", isWide ? "sm:max-w-2xl" : "")}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm"
            style={{ backgroundColor: "var(--agency-primary)" }}
          >
            <Tag className="h-3.5 w-3.5" />
            {campaign.requiresCode ? "Kodla indirim" : "İndirim"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
            <CalendarClock className="h-3.5 w-3.5" />
            {daysLeft !== null && daysLeft <= 14
              ? daysLeft === 0
                ? "Son gün"
                : `Son ${daysLeft} gün`
              : `${formatDate(campaign.endAt)} tarihine kadar`}
          </span>
        </div>

        <div>
          <p className="flex items-baseline gap-3">
            <span className="text-6xl font-bold leading-none tracking-tight sm:text-7xl">{discountAmount(campaign)}</span>
            <span className="text-xl font-semibold uppercase tracking-wide text-white/85">indirim</span>
          </p>
          <h3 className="mt-4 text-2xl font-semibold leading-snug sm:text-3xl" style={{ fontFamily: "var(--font-heading-active)" }}>
            {campaign.name}
          </h3>
          {campaign.shortPromoText ? (
            <p className="mt-2 line-clamp-2 max-w-xl text-base text-white/85 sm:text-lg">{campaign.shortPromoText}</p>
          ) : null}

          <Countdown endAt={campaign.endAt} className="mt-5" />

          <p className="mt-3 text-sm text-white/70">
            {formatDate(campaign.endAt)} tarihine kadar geçerli
            {campaign.minimumAmount !== null ? ` · Minimum ${formatCurrency(campaign.minimumAmount)}` : ""}
          </p>
          {detailed && campaign.description ? (
            <p className="mt-3 line-clamp-4 max-w-xl whitespace-pre-line text-sm leading-relaxed text-white/80">{campaign.description}</p>
          ) : null}
          {detailed && campaign.terms ? <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/60">{campaign.terms}</p> : null}

          {campaign.publicCodes.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {campaign.publicCodes.map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-2 rounded-lg border border-dashed border-white/60 bg-white/10 px-3 py-1.5 font-mono text-sm font-semibold backdrop-blur-sm"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {code}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={href}
              onClick={handleClick}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-dark shadow-lifted transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {singleTour ? "Turu İncele" : "Turları İncele"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            {!campaign.appliesToAllTours && campaign.tours.length > 1
              ? campaign.tours.slice(0, 3).map((tour) => (
                  <Link
                    key={tour.id}
                    href={`/agency/${agencySlug}/turlar/${tour.slug}`}
                    onClick={handleClick}
                    className="max-w-[12rem] truncate rounded-full border border-white/40 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/15"
                  >
                    {tour.name}
                  </Link>
                ))
              : null}
          </div>
        </div>
      </div>
    </article>
  );
}
