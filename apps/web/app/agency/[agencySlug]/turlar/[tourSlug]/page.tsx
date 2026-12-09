import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronRight, Clock, MapPin, Tag, Users } from "lucide-react";
import { AvailableDepartures } from "@/components/public/available-departures";
import { BookingCTA } from "@/components/public/booking-cta";
import { RelatedTours } from "@/components/public/related-tours";
import { ShareButton } from "@/components/public/share-button";
import { FavoriteButton } from "@/components/public/favorite-button";
import { TourGallery } from "@/components/public/tour-gallery";
import { TourItinerary } from "@/components/public/tour-itinerary";
import { TourBookingProvider } from "@/components/public/tour-booking-context";
import { TourSectionNav } from "@/components/public/tour-section-nav";
import { TourViewTracker } from "@/components/public/tour-view-tracker";
import { TourReviews } from "@/components/public/tour-reviews";
import { RatingChip } from "@/components/public/star-rating";
import { getAgencyBySlug, getAgencyTourBySlug, getAgencyTours, getTourDepartures, getTourDiscounts, getTourReviews, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";
import { formatCurrency, formatDate, formatTourDuration } from "@/lib/utils";

interface TourDetailProps {
  params: Promise<{ agencySlug: string; tourSlug: string }>;
}

export async function generateMetadata({ params }: TourDetailProps): Promise<Metadata> {
  const { agencySlug, tourSlug } = await params;
  const [agency, tour] = await Promise.all([
    getAgencyBySlug(agencySlug),
    getAgencyTourBySlug(agencySlug, tourSlug),
  ]);
  if (!agency || !tour) return notFoundMetadata(agencySlug);

  return {
    title: `${tour.name} | ${agency.name}`,
    description: tour.shortDescription,
    openGraph: {
      title: `${tour.name} | ${agency.name}`,
      description: tour.shortDescription,
      images: tour.coverImageUrl ? [tour.coverImageUrl] : undefined,
    },
  };
}

export default async function TourDetailPage({ params }: TourDetailProps) {
  const { agencySlug, tourSlug } = await params;
  const [agency, tour] = await Promise.all([
    getAgencyBySlug(agencySlug),
    getAgencyTourBySlug(agencySlug, tourSlug),
  ]);

  if (!agency || !tour) {
    notFound();
  }

  const [allTours, departures, config, discounts, reviews] = await Promise.all([
    getAgencyTours(agencySlug),
    getTourDepartures(agencySlug, tourSlug),
    getWebsiteConfig(agencySlug),
    getTourDiscounts(agencySlug, [tour.id]),
    getTourReviews(agencySlug, tourSlug),
  ]);
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const discount = discounts[tour.id];
  const direction = theme.designDirection;

  // Real, at-a-glance booking facts drawn from the tour's open departures.
  const openDepartures = departures
    .filter((departure) => departure.status === "active" && departure.remainingCapacity > 0)
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const nextDeparture = openDepartures[0] ?? null;
  const fromPrice = openDepartures.length > 0 ? Math.min(...openDepartures.map((departure) => departure.adultPrice)) : tour.pricePerPerson;
  const facts = [
    { icon: Clock, label: "Süre", value: formatTourDuration(tour.durationDays, tour.durationNights) },
    { icon: CalendarDays, label: "Sonraki kalkış", value: nextDeparture ? formatDate(nextDeparture.startDate) : "Tarih yakında" },
    {
      icon: Users,
      label: "Kalan yer",
      value: nextDeparture ? `${nextDeparture.remainingCapacity} kişilik` : "Şu an dolu",
    },
    { icon: Tag, label: "Başlangıç fiyatı", value: formatCurrency(fromPrice, tour.currency) },
  ];

  const heroHeightClass =
    direction === "premium_travel"
      ? "min-h-[560px] sm:min-h-[680px]"
      : direction === "adventure_discovery"
        ? "min-h-[400px] sm:min-h-[480px]"
        : "min-h-[460px] sm:min-h-[560px]";
  const heroTitleClass =
    direction === "premium_travel"
      ? "mt-3 max-w-2xl font-display text-4xl italic tracking-tight text-white sm:text-6xl"
      : direction === "adventure_discovery"
        ? "mt-2 max-w-3xl text-3xl font-extrabold uppercase tracking-tight text-white sm:text-5xl"
        : "mt-3 max-w-4xl font-display text-4xl font-semibold tracking-tight text-white sm:text-6xl";
  const heroCategoryClass =
    direction === "premium_travel"
      ? "text-xs font-medium uppercase tracking-[0.25em] text-white/80"
      : direction === "adventure_discovery"
        ? "inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-white"
        : "inline-flex w-fit rounded-full border border-white/40 bg-white/15 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur-sm";

  // Rich-result markup so search engines can show the stars — only when there are real reviews.
  const structuredData =
    reviews.summary.count > 0 && reviews.summary.average !== null
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: tour.name,
          description: tour.shortDescription,
          image: tour.coverImageUrl ?? undefined,
          brand: { "@type": "Brand", name: agency.name },
          offers: { "@type": "Offer", price: tour.pricePerPerson, priceCurrency: tour.currency, availability: "https://schema.org/InStock" },
          aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.summary.average, reviewCount: reviews.summary.count, bestRating: 5, worstRating: 1 },
        }
      : null;

  return (
    <>
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      ) : null}
      <TourViewTracker agencySlug={agencySlug} tourId={tour.id} />
      <section className={`relative -mt-20 flex items-end overflow-hidden sm:-mt-24 ${heroHeightClass}`}>
        {tour.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tour.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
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
              "linear-gradient(to bottom, rgba(16,24,40,0.55) 0%, rgba(16,24,40,0.1) 30%, rgba(16,24,40,0.85) 100%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-40"
          style={{ background: "linear-gradient(to bottom, rgba(16,24,40,0.8), rgba(16,24,40,0))" }}
        />

        <div className="container relative pb-20 pt-32 sm:pb-28 sm:pt-40">
          <p className={heroCategoryClass} style={direction === "adventure_discovery" ? { backgroundColor: "var(--agency-primary)" } : undefined}>
            {tour.category}
          </p>
          <h1 className={heroTitleClass}>{tour.name}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">{tour.shortDescription}</p>
          <div data-sharp className="mt-6 flex flex-wrap gap-3 text-sm font-medium text-white sm:text-base">
            {[
              { icon: MapPin, text: tour.location },
              { icon: Clock, text: formatTourDuration(tour.durationDays, tour.durationNights) },
              { icon: Users, text: `${tour.capacity} kişi kapasiteli` },
            ].map(({ icon: Icon, text }) => (
              <span key={text} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 backdrop-blur-sm">
                <Icon className="h-4 w-4" />
                {text}
              </span>
            ))}
            {reviews.summary.count > 0 ? (
              <a href="#degerlendirmeler" className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 backdrop-blur-sm transition-colors hover:bg-white/25">
                <RatingChip average={reviews.summary.average} count={reviews.summary.count} tone="dark" />
                <span className="text-white/80">değerlendirme</span>
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <div data-sharp className="container relative z-10 -mt-12 sm:-mt-14">
        <div className="anim-slide-up grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-lifted-lg sm:grid-cols-4">
          {facts.map((fact) => {
            const Icon = fact.icon;
            return (
              <div key={fact.label} className="flex items-center gap-3 bg-white px-4 py-4 sm:px-5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 10%, white)", color: "var(--agency-primary)" }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium uppercase tracking-wide text-muted">{fact.label}</span>
                  <span className="block truncate text-sm font-bold text-dark sm:text-base">{fact.value}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 border-b border-border bg-white">
        <nav aria-label="Sayfa yolu" className="container flex items-center justify-between gap-3 py-4">
          <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <Link href={`/agency/${agencySlug}`} className="shrink-0 hover:text-dark">
              Ana Sayfa
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <Link href={`/agency/${agencySlug}/turlar`} className="shrink-0 hover:text-dark">
              Turlar
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="truncate text-dark">{tour.name}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <FavoriteButton agencySlug={agencySlug} tour={tour} />
            <ShareButton title={tour.name} text={tour.shortDescription} />
          </div>
        </nav>
      </div>

      <TourBookingProvider departures={departures}>
        <div className="container py-8 pb-32 sm:py-12 lg:pb-16">
          <TourSectionNav
            items={[
              { id: "genel-bakis", label: "Genel Bakış" },
              { id: "musait-tarihler", label: "Müsait Tarihler" },
              { id: "program", label: "Program" },
              { id: "dahil", label: "Dahil / Hariç" },
              { id: "onemli-bilgiler", label: "Önemli Bilgiler" },
              { id: "degerlendirmeler", label: reviews.summary.count > 0 ? `Değerlendirmeler (${reviews.summary.count})` : "Değerlendirmeler" },
            ]}
          />

          <TourGallery tour={tour} />

          <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-12 lg:grid-cols-12 lg:gap-14">
            <div className="min-w-0 space-y-12 lg:col-span-8">
              <section id="genel-bakis" data-sharp className="scroll-mt-40">
                <h2 className="text-2xl font-semibold text-dark">Tur Hakkında</h2>
                <p className="mt-4 whitespace-pre-line text-base leading-8 text-muted sm:text-lg sm:leading-8">
                  {tour.description || "Bu tur için detaylı açıklama henüz eklenmedi."}
                </p>
              </section>

              <div id="musait-tarihler" className="scroll-mt-40">
                <AvailableDepartures currency={tour.currency} />
              </div>

              <TourItinerary tour={tour} />

              <TourReviews agencySlug={agencySlug} tourSlug={tourSlug} initial={reviews} />
            </div>

            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <BookingCTA agencySlug={agencySlug} agency={agency} tour={tour} theme={theme} discount={discount} />
              </div>
            </aside>
          </div>
        </div>
      </TourBookingProvider>

      <RelatedTours
        agencySlug={agencySlug}
        tours={allTours}
        currentTourId={tour.id}
        category={tour.category}
        theme={theme}
      />
    </>
  );
}
