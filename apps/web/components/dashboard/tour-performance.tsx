import { formatCurrency } from "@/lib/utils";
import type { TourPerformance } from "@/lib/types";

export function TourPerformanceList({ tours }: { tours: TourPerformance[] }) {
  return (
    <div className="divide-y divide-border">
      {tours.map((tour) => (
        <div key={tour.id} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-dark">{tour.name}</p>
            <p className="mt-0.5 text-xs text-muted">{tour.bookings} rezervasyon</p>
            <div className="mt-2 h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${tour.occupancy}%` }}
              />
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold text-dark">{formatCurrency(tour.revenue)}</p>
            <p className="mt-0.5 text-xs text-muted">%{tour.occupancy} doluluk</p>
          </div>
        </div>
      ))}
    </div>
  );
}
