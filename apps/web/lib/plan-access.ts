"use client";

import { useAuthContext } from "./auth-context";
import { useBilling } from "./billing-context";

/** Dashboard features a plan can switch off (see PackageFeatures). */
export type GatedFeature = "blog" | "calendar" | "reviewReplies";

/**
 * What the current plan allows, for the owner and for staff alike. The plan
 * summary the owner loads (fresh after a plan change) wins when present; the
 * list that comes with /auth/me covers everyone else. The API enforces every
 * one of these again — this decides what the screen shows.
 */
export function usePlanFeatures() {
  const { planFeatures, isOwner } = useAuthContext();
  const { billing } = useBilling();
  const features = billing?.currentPackage?.features ?? planFeatures;

  return {
    isLocked: (feature: GatedFeature) => features[feature] === false,
    /** Name of the cheapest higher plan that includes the feature (owners only; null otherwise). */
    unlockingPlan: (feature: GatedFeature): string | null =>
      billing?.plans.find((plan) => plan.relation === "upgrade" && plan.package.features[feature] !== false)?.package.name ?? null,
    /** Only the main manager can change the plan. */
    canUpgrade: isOwner,
  };
}
