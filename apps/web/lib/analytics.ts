import { apiClient } from "./api-client";
import { isDemoSlug } from "./demo/constants";
import { hasAnalyticsConsent } from "./consent";

/**
 * All agency storefronts share one browser origin (no custom domains yet),
 * so the session id is namespaced per agencySlug — the same pattern used
 * for the customer-auth token (see customer-auth.ts). Without this, a
 * visitor browsing two different agencies' sites in one browser would blend
 * into a single "session" across unrelated tenants.
 */
function sessionKey(agencySlug: string): string {
  return `turventa_analytics_session:${agencySlug}`;
}

export function getAnalyticsSessionId(agencySlug: string): string | null {
  // No visit number is created or read until the visitor has agreed to statistics.
  if (!hasAnalyticsConsent()) return null;
  try {
    let id = window.localStorage.getItem(sessionKey(agencySlug));
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(sessionKey(agencySlug), id);
    }
    return id;
  } catch {
    // Storage blocked (private mode, disabled storage, etc.) — analytics is
    // best-effort and must never block the actual booking flow.
    return null;
  }
}

export interface UtmParams {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

/** Reads utm_source/utm_medium/utm_campaign from the current URL, if present. */
export function readUtmFromLocation(): UtmParams {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source")?.slice(0, 100) || undefined;
  const utmMedium = params.get("utm_medium")?.slice(0, 100) || undefined;
  const utmCampaign = params.get("utm_campaign")?.slice(0, 100) || undefined;
  return { utmSource, utmMedium, utmCampaign };
}

export type AnalyticsEventType =
  | "page_view"
  | "tour_view"
  | "campaign_view"
  | "campaign_click"
  | "booking_form_start"
  | "discount_code_applied"
  | "booking_submit";

interface TrackOptions {
  path?: string;
  tourId?: string;
  campaignId?: string;
  discountCodeId?: string;
}

/**
 * Fire-and-forget — a failed or blocked analytics request must never
 * disrupt the visitor's actual browsing or booking flow. Every call carries
 * a fresh client-generated eventId so an accidental double-fire (e.g. a
 * fast double-click) is deduplicated server-side rather than inflating a
 * funnel count.
 */
export function track(agencySlug: string, type: AnalyticsEventType, options: TrackOptions = {}): void {
  if (isDemoSlug(agencySlug)) return;
  const sessionId = getAnalyticsSessionId(agencySlug);
  if (!sessionId) return;

  const utm = readUtmFromLocation();

  apiClient
    .post(`/public/agencies/${agencySlug}/analytics/events`, {
      type,
      sessionId,
      path: options.path ?? (typeof window !== "undefined" ? window.location.pathname : undefined),
      tourId: options.tourId,
      campaignId: options.campaignId,
      discountCodeId: options.discountCodeId,
      utmSource: utm.utmSource,
      utmMedium: utm.utmMedium,
      utmCampaign: utm.utmCampaign,
      eventId: crypto.randomUUID(),
    })
    .catch(() => {
      // Best-effort — see function doc comment.
    });
}
