import { AppError } from "../utils/app-error";
import type { SubscriptionStatus } from "../models/subscription.model";

/**
 * The single source of truth for which subscription status transitions are
 * allowed. Unlike booking status (customer-facing, strict), this is an
 * admin-only control surface, so it's deliberately a little more permissive
 * (an admin can manually reinstate an expired or cancelled subscription) —
 * but still centralized and explicit rather than left open:
 *
 * - trial is a one-way exit: trial → active | expired | cancelled, never back.
 * - active ↔ expired/cancelled, and both of those can be reinstated to
 *   active by an admin (e.g. a manual payment was confirmed out of band).
 */
const ALLOWED_TRANSITIONS: Record<SubscriptionStatus, SubscriptionStatus[]> = {
  trial: ["active", "expired", "cancelled"],
  active: ["expired", "cancelled"],
  expired: ["active", "cancelled"],
  cancelled: ["active"],
};

export const SUBSCRIPTION_STATUS_LABELS_TR: Record<SubscriptionStatus, string> = {
  trial: "Deneme",
  active: "Aktif",
  expired: "Süresi Dolmuş",
  cancelled: "İptal Edildi",
};

/** Throws a 409 AppError if `from -> to` isn't an allowed transition. No-op (not an error) if `from === to`. */
export function assertValidSubscriptionTransition(from: SubscriptionStatus, to: SubscriptionStatus): void {
  if (from === to) return;

  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `"${SUBSCRIPTION_STATUS_LABELS_TR[from]}" durumundaki bir abonelik doğrudan "${SUBSCRIPTION_STATUS_LABELS_TR[to]}" durumuna geçemez.`,
      409
    );
  }
}
