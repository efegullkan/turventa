"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/** Fires exactly one tour_view per mount — guarded so React StrictMode's
 * dev-time double-invoke of effects never double-counts a single visit. */
export function TourViewTracker({ agencySlug, tourId }: { agencySlug: string; tourId: string }) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    track(agencySlug, "tour_view", { tourId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
