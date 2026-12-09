import type {
  BookingPaymentDTO,
  BookingSource,
  BookingStatus,
  BookingStatusHistoryDTO,
  CustomerDTO,
  PaymentStatus,
  TourDTO,
} from "@turventa/shared";

/**
 * View-model shapes used across dashboard components. Decoupled from the
 * API's wire format (lib/api-client.ts) so UI components stay simple to
 * reuse regardless of which endpoint produced the data.
 */

export interface BookingListItem {
  id: string;
  acentaId: string;
  tourId: string;
  departureId: string | null;
  customerId: string;
  tourName: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  status: BookingStatus;
  participantCount: number;
  adultCount: number | null;
  childCount: number | null;
  adultPriceSnapshot: number | null;
  childPriceSnapshot: number | null;
  totalPrice: number;
  currency: string;
  reference: string;
  source: BookingSource;
  notes: string | null;
  paymentStatus: PaymentStatus;
  collectedAmount: number;
  remainingAmount: number;
  departureStartDate: string | null;
  departureEndDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedBookings {
  items: BookingListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BookingDepartureSummary {
  id: string;
  startDate: string;
  endDate: string;
  adultPrice: number;
  childPrice: number;
  status: "active" | "inactive";
}

export interface BookingDetailItem extends BookingListItem {
  tour: TourDTO | null;
  customer: CustomerDTO | null;
  departure: BookingDepartureSummary | null;
}

export interface BookingDetailResponse {
  booking: BookingDetailItem;
  statusHistory: BookingStatusHistoryDTO[];
  payments: BookingPaymentDTO[];
}

export interface CustomerWithBookings {
  customer: CustomerDTO;
  bookings: BookingListItem[];
  stats: {
    bookingCount: number;
    activeBookingCount: number;
    lastBookingAt: string | null;
    totalSpent: number;
  };
  nextFollowUpAt: string | null;
}

export interface RecentBooking {
  id: string;
  reference: string;
  customerName: string;
  tourName: string;
  date: string;
  amount: number;
  status: BookingStatus;
}

export interface TourPerformance {
  id: string;
  name: string;
  bookings: number;
  revenue: number;
  occupancy: number;
}

export interface SalesPoint {
  month: string;
  sales: number;
}
