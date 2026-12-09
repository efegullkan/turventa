import type { TourDTO } from "@turventa/shared";
import type { BookingListItem, SalesPoint, TourPerformance } from "./types";

const MONTH_LABELS_TR = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
];

/** Builds a 10-month sales trend from real bookings, most recent month last. */
export function buildSalesSeries(bookings: BookingListItem[]): SalesPoint[] {
  const now = new Date();
  const months = Array.from({ length: 10 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (9 - index), 1);
    return { key: `${date.getFullYear()}-${date.getMonth()}`, label: MONTH_LABELS_TR[date.getMonth()] };
  });

  const totals = new Map(months.map((month) => [month.key, 0]));

  for (const booking of bookings) {
    if (booking.status === "cancelled" || booking.status === "rejected") continue;
    const date = new Date(booking.createdAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    if (totals.has(key)) {
      totals.set(key, (totals.get(key) ?? 0) + booking.totalPrice);
    }
  }

  return months.map((month) => ({ month: month.label, sales: totals.get(month.key) ?? 0 }));
}

/** Aggregates booking revenue/occupancy per tour, top performers first. */
export function buildTourPerformance(tours: TourDTO[], bookings: BookingListItem[]): TourPerformance[] {
  return tours
    .map((tour) => {
      const tourBookings = bookings.filter(
        (b) => b.tourId === tour.id && b.status !== "cancelled" && b.status !== "rejected"
      );
      const revenue = tourBookings.reduce((sum, b) => sum + b.totalPrice, 0);
      const participants = tourBookings.reduce((sum, b) => sum + b.participantCount, 0);
      const occupancy = tour.capacity > 0 ? Math.min(100, Math.round((participants / tour.capacity) * 100)) : 0;

      return { id: tour.id, name: tour.name, bookings: tourBookings.length, revenue, occupancy };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 4);
}
