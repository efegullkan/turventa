import type { TourDTO, WebsiteTheme } from "@turventa/shared";
import { TourCard } from "./tour-card";

interface RelatedToursProps {
  agencySlug: string;
  tours: TourDTO[];
  currentTourId: string;
  category: string;
  theme?: WebsiteTheme;
}

export function RelatedTours({ agencySlug, tours, currentTourId, category, theme }: RelatedToursProps) {
  const related = tours.filter((tour) => tour.id !== currentTourId && tour.category === category).slice(0, 3);

  if (related.length === 0) return null;

  return (
    <section data-sharp className="border-t border-border bg-surface py-16 sm:py-24">
      <div className="container">
        <span className={theme?.designDirection === "premium_travel" ? "text-xs font-semibold uppercase tracking-[0.2em]" : "text-sm font-semibold uppercase tracking-[0.16em]"} style={{ color: "var(--agency-primary)" }}>
          İlginizi Çekebilir
        </span>
        <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-dark sm:text-4xl">
          Benzer Turlar
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {related.map((tour) => (
            <TourCard key={tour.id} agencySlug={agencySlug} tour={tour} theme={theme} />
          ))}
        </div>
      </div>
    </section>
  );
}
