import type { BookingStatus } from "@turventa/shared";

/** Mirrors apps/api/src/services/booking-transitions.ts — kept in sync by
 * hand since the two packages don't share runtime code. The API is still
 * the authority; this only drives which options the UI offers so users
 * aren't shown a transition that would just bounce off the server. */
export const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "cancelled"],
  rejected: [],
  cancelled: ["confirmed"],
  completed: [],
};

export const STATUS_LABELS_TR: Record<BookingStatus, string> = {
  pending: "Bekliyor",
  confirmed: "Onaylandı",
  rejected: "Reddedildi",
  cancelled: "İptal Edildi",
  completed: "Tamamlandı",
};

export const STATUS_BADGE_VARIANT: Record<BookingStatus, "success" | "warning" | "neutral" | "default"> = {
  pending: "warning",
  confirmed: "success",
  rejected: "neutral",
  cancelled: "neutral",
  completed: "default",
};
