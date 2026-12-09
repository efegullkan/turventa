"use client";

import { useMemo, useState } from "react";
import type { TourDisplayDiscountDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { cn } from "@/lib/utils";
import { TourCard } from "./tour-card";

/** Featured tours with category tabs — switching tabs re-deals the cards with a
 * small entrance animation. Shown when there are enough tours across at least
 * two categories for filtering to be meaningful. */
export function FeaturedToursTabs({
  agencySlug,
  tours,
  theme,
  discounts,
}: {
  agencySlug: string;
  tours: TourDTO[];
  theme: WebsiteTheme;
  discounts?: Record<string, TourDisplayDiscountDTO>;
}) {
  const [category, setCategory] = useState<string>("all");
  const categories = useMemo(() => Array.from(new Set(tours.map((tour) => tour.category))), [tours]);
  const visible = category === "all" ? tours : tours.filter((tour) => tour.category === category);

  return (
    <div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {["all", ...categories].map((item) => {
          const isActive = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={isActive}
              className={cn(
                "shrink-0 rounded-full border px-5 py-2.5 text-sm font-semibold transition-all duration-300",
                isActive ? "border-transparent text-white shadow-card" : "border-border bg-white text-muted hover:text-dark"
              )}
              style={isActive ? { backgroundColor: "var(--agency-primary)" } : undefined}
            >
              {item === "all" ? "Tümü" : item}
            </button>
          );
        })}
      </div>

      <div key={category} className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {visible.map((tour, index) => (
          <div key={tour.id} className="anim-slide-up h-full" style={{ animationDelay: `${index * 80}ms` }}>
            <TourCard agencySlug={agencySlug} tour={tour} theme={theme} discount={discounts?.[tour.id]} />
          </div>
        ))}
      </div>
    </div>
  );
}
