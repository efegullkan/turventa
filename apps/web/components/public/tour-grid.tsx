import { Map } from "lucide-react";
import type { TourDisplayDiscountDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { EmptyState } from "@/components/ui/empty-state";
import { TourCard } from "./tour-card";
import { Reveal } from "./motion";

export function TourGrid({
  agencySlug,
  tours,
  theme,
  discounts,
}: {
  agencySlug: string;
  tours: TourDTO[];
  theme?: WebsiteTheme;
  discounts?: Record<string, TourDisplayDiscountDTO>;
}) {
  if (tours.length === 0) {
    return (
      <EmptyState
        icon={<Map className="h-5 w-5" />}
        title="Tur bulunamadı"
        description="Yakında yeni turlarımızı burada görebileceksiniz."
      />
    );
  }

  const gapClass = theme?.designDirection === "premium_travel" ? "gap-10 sm:gap-12" : "gap-6 lg:gap-8";

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${gapClass}`}>
      {tours.map((tour, index) => (
        <Reveal key={tour.id} delay={(index % 3) * 110} className="h-full">
          <TourCard agencySlug={agencySlug} tour={tour} theme={theme} discount={discounts?.[tour.id]} />
        </Reveal>
      ))}
    </div>
  );
}
