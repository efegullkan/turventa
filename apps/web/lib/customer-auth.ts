/** Every storage key is namespaced by agencySlug — all agency storefronts
 * share one browser origin (turventa.com), so without this a customer
 * logged into Agency A's site would also appear logged in on Agency B's
 * site (or worse, overwrite Agency B's own stored session) the moment both
 * are visited in the same browser. This is the client-side half of the
 * tenant isolation the backend enforces with requireCustomerAuth. */
function tokenKey(agencySlug: string): string {
  return `turventa_customer_token:${agencySlug}`;
}

export function storeCustomerToken(agencySlug: string, token: string): void {
  try {
    window.localStorage.setItem(tokenKey(agencySlug), token);
  } catch {
    // Storage may be unavailable (e.g. private browsing); auth simply won't persist.
  }
}

export function getCustomerToken(agencySlug: string): string | null {
  try {
    return window.localStorage.getItem(tokenKey(agencySlug));
  } catch {
    return null;
  }
}

export function clearCustomerToken(agencySlug: string): void {
  try {
    window.localStorage.removeItem(tokenKey(agencySlug));
  } catch {
    // Nothing to clear.
  }
}
