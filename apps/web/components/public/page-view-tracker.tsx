"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

/** Fires exactly one page_view per route change — keyed on pathname, not on
 * every render, so client-side re-renders within the same route never
 * double-count a visit. Mounted once in PublicSiteLayout so it covers every
 * page under an agency's storefront. */
export function PageViewTracker({ agencySlug }: { agencySlug: string }) {
  const pathname = usePathname();

  useEffect(() => {
    track(agencySlug, "page_view", { path: pathname });
  }, [agencySlug, pathname]);

  return null;
}
