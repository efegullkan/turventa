import type { SubscriptionStatus } from "../models/subscription.model";

interface LapseInput {
  status: SubscriptionStatus;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
}

/**
 * Has this subscription run out? True for an expired or cancelled one, and
 * also for a trial/active one whose end date has already passed even though
 * the hourly job hasn't flipped its status yet — the end date is what
 * matters, not when the housekeeping ran. An agency with no subscription at
 * all (legacy account) is never lapsed.
 */
export function isSubscriptionLapsed(subscription: LapseInput | null | undefined, now = new Date()): boolean {
  if (!subscription) return false;
  if (subscription.status === "expired" || subscription.status === "cancelled") return true;
  const end = subscription.status === "trial" ? subscription.trialEndsAt : subscription.currentPeriodEnd;
  return end !== null && end.getTime() < now.getTime();
}
