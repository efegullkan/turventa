// Deliberately a separate storage key and a separate module from lib/auth.ts
// (the agency token helper) — an admin session and an agency session must
// never be able to bleed into each other in the same browser.
const ADMIN_TOKEN_KEY = "turventa_admin_token";

export function storeAdminToken(token: string): void {
  try {
    window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Storage may be unavailable (e.g. private browsing); auth simply won't persist.
  }
}

export function getAdminToken(): string | null {
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearAdminToken(): void {
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
}
