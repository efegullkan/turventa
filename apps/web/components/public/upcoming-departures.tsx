import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import type { TourDTO, TourDepartureDTO, WebsiteTheme } from "@turventa/shared";
import { getTourDepartures } from "@/lib/public-site";
import { cn, formatCurrency, formatTourDuration } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";

const DAY = new Intl.DateTimeFormat("tr-TR", { day: "2-digit" });
const MONTH = new Intl.DateTimeFormat("tr-TR", { month: "short" });

interface UpcomingDeparturesProps {
  agencySlug: string;
  tours: TourDTO[];
  theme: WebsiteTheme;
}

/** "Yaklaşan Kalkışlar": the soonest bookable departures across all tours —
 * the first thing a customer with a date in mind wants to see. Built from the
 * real departure data of up to eight tours; renders nothing if none are open. */
export async function UpcomingDepartures({ agencySlug, tours, theme }: UpcomingDeparturesProps) {
  const candidates = tours.filter((tour) => tour.status === "published").slice(0, 8);
  const lists = await Promise.all(candidates.map((tour) => getTourDepartures(agencySlug, tour.slug)));

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const upcoming = candidates
    .flatMap((tour, index) =>
      lists[index]
        .filter(
          (departure: TourDepartureDTO) =>
            departure.status === "active" &&
            departure.remainingCapacity > 0 &&
            new Date(departure.startDate).getTime() >= startOfToday.getTime()
        )
        .map((departure: TourDepartureDTO) => ({ tour, departure }))
    )
    .sort((a, b) => new Date(a.departure.startDate).getTime() - new Date(b.departure.startDate).getTime())
    .slice(0, 4);

  if (upcoming.length === 0) return null;

  return (
    <section data-sharp className={sectionSpacing(theme)} style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 4%, white)" }}>
      <div className="container">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
              Hemen Rezervasyon Yapın
            </span>
            <h2
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
            >
              Yaklaşan Kalkışlar
            </h2>
            <p className="mt-3 text-base text-muted sm:text-lg">En yakın tarihli, kontenjanı açık turlar.</p>
          </div>
          <Link
            href={`/agency/${agencySlug}/turlar`}
            className="inline-flex items-center gap-1.5 text-base font-semibold"
            style={{ color: "var(--agency-primary)" }}
          >
            Tüm turlar <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {upcoming.map(({ tour, departure }, index) => {
            const start = new Date(departure.startDate);
            const isLow = departure.remainingCapacity <= 5;
            return (
              <Reveal key={departure.id} delay={index * 100} className="h-full">
                <Link
                  href={`/agency/${agencySlug}/turlar/${tour.slug}`}
                  className="group flex h-full items-stretch gap-4 border border-border bg-white p-3 shadow-subtle transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted sm:gap-5 sm:p-4"
                  style={{ borderRadius: "var(--radius-card)" }}
                >
                  <div
                    className="flex w-[68px] shrink-0 flex-col items-center justify-center rounded-xl py-3 text-white sm:w-20"
                    style={{ backgroundColor: "var(--agency-secondary)" }}
                  >
                    <span className="text-3xl font-extrabold leading-none">{DAY.format(start)}</span>
                    <span className="mt-1 text-xs font-semibold uppercase tracking-wider opacity-80">{MONTH.format(start)}</span>
                  </div>

                  <div className="relative hidden w-28 shrink-0 overflow-hidden rounded-xl sm:block">
                    {tour.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tour.coverImageUrl}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }} />
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <h3 className="truncate text-base font-bold text-dark sm:text-lg">{tour.name}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {tour.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatTourDuration(tour.durationDays, tour.durationNights)}
                      </span>
                    </p>
                    <span
                      className={cn(
                        "mt-2 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                        isLow ? "bg-amber-50 text-amber-700" : "bg-surface text-muted"
                      )}
                    >
                      <Users className="h-3 w-3" />
                      {isLow ? `Son ${departure.remainingCapacity} yer` : `${departure.remainingCapacity} yer müsait`}
                    </span>
                  </div>

                  <div className="flex shrink-0 flex-col items-end justify-center text-right">
                    <span className="text-xs text-muted">Kişi başı</span>
                    <span className="text-xl font-extrabold tabular-nums" style={{ color: "var(--agency-primary)" }}>
                      {formatCurrency(departure.adultPrice, tour.currency)}
                    </span>
                    <span
                      className="mt-2 flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:translate-x-1"
                      style={{ backgroundColor: "var(--agency-primary)" }}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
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
