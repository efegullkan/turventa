/**
 * The visitor's cookie / storage choice on agency websites. Only one thing
 * needs consent: the anonymous visit number used for the agency's traffic
 * statistics. Everything else the site stores (the signed-in session, this
 * choice itself) is strictly necessary and needs none.
 */

const CONSENT_KEY = "turventa_consent";
const ANALYTICS_SESSION_PREFIX = "turventa_analytics_session:";

/** Fired on `window` when the choice changes. */
export const CONSENT_CHANGED_EVENT = "turventa:consent-changed";
/** Fire it to show the banner again ("Çerez tercihleri" link). */
export const CONSENT_OPEN_EVENT = "turventa:consent-open";

export interface ConsentState {
  analytics: boolean;
  decidedAt: string;
}

export function getConsent(): ConsentState | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (typeof parsed.analytics !== "boolean") return null;
    return { analytics: parsed.analytics, decidedAt: String(parsed.decidedAt ?? "") };
  } catch {
    return null;
  }
}

/** Statistics are off until the visitor has said yes. */
export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  return getConsent()?.analytics === true;
}

export function setConsent(analytics: boolean): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, decidedAt: new Date().toISOString() }));
    if (!analytics) {
      // Withdrawing consent also removes what it allowed.
      for (let index = window.localStorage.length - 1; index >= 0; index--) {
        const key = window.localStorage.key(index);
        if (key?.startsWith(ANALYTICS_SESSION_PREFIX)) window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage unavailable: nothing was stored, so nothing needs consent.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
}

export function openConsentPreferences(): void {
  window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}
