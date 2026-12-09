import { AppError } from "../utils/app-error";
import type { BookingStatus } from "../models/booking.model";

/**
 * The single source of truth for which booking status transitions are
 * allowed. Business rules, decided explicitly rather than left open:
 *
 * - pending → confirmed | rejected | cancelled
 * - confirmed → completed | cancelled
 * - rejected is terminal — a rejected request must be re-created, not
 *   silently flipped to confirmed.
 * - completed is terminal — a trip that already happened doesn't change
 *   state through this flow.
 * - cancelled → confirmed is the one reinstatement path (e.g. the agency
 *   cancelled by mistake, or the customer changed their mind back);
 *   capacity is re-checked for it in bookings.service.ts since the seats
 *   may have been taken by someone else in the meantime.
 */
const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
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

/** Throws a 409 AppError if `from -> to` isn't an allowed transition. No-op (not an error) if `from === to`. */
export function assertValidTransition(from: BookingStatus, to: BookingStatus): void {
  if (from === to) return;

  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `"${STATUS_LABELS_TR[from]}" durumundaki bir rezervasyon doğrudan "${STATUS_LABELS_TR[to]}" durumuna geçemez.`,
      409
    );
  }
}
