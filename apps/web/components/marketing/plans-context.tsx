"use client";

import { createContext, useContext, useMemo } from "react";
import type { PackageDTO } from "@turventa/shared";

/** The plans a platform admin manages, handed to every marketing component that
 * shows a price, a limit or a plan name — so nothing on the public site is typed
 * in by hand and nothing can go stale when a plan changes. */

interface MarketingPlans {
  /** Cheapest first, exactly as GET /public/packages returns them. */
  packages: PackageDTO[];
  /** The middle plan: the one the sign-up form recommends. */
  featured: PackageDTO | null;
}

const PlansContext = createContext<MarketingPlans>({ packages: [], featured: null });

export function MarketingPlansProvider({ packages, children }: { packages: PackageDTO[]; children: React.ReactNode }) {
  const value = useMemo<MarketingPlans>(() => ({ packages, featured: packages.length > 0 ? packages[Math.floor((packages.length - 1) / 2)] : null }), [packages]);
  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>;
}

export function useMarketingPlans(): MarketingPlans {
  return useContext(PlansContext);
}

/** "10" or "Sınırsız" for a plan limit. */
export function limitText(limit: number | null): string {
  return limit === null ? "Sınırsız" : String(limit);
}
