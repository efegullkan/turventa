/** The agency dashboard's demo mode: a visitor who has not signed up can walk
 * through the real dashboard screens, answered from made-up data in the
 * browser (lib/dashboard-demo/api.ts). Nothing is sent to the API, so there is
 * no tenant, no database row and nothing to clean up.
 *
 * The flag lives in sessionStorage so it belongs to one tab and never touches a
 * real signed-in session (which stays in localStorage). */

const KEY = "tv_dashboard_demo";
let memoryFlag = false;

export const DEMO_TOKEN = "demo-dashboard-token";

/** Fired on `window` whenever the demo swallows a change the visitor tried to make. */
export const DEMO_WRITE_EVENT = "turventa:demo-write";

export const DASHBOARD_DEMO_PATH = "/dashboard-demo";

export function isDashboardDemo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(KEY) === "1" || memoryFlag;
  } catch {
    return memoryFlag;
  }
}

export function enterDashboardDemo(): void {
  memoryFlag = true;
  try {
    window.sessionStorage.setItem(KEY, "1");
  } catch {
    // Storage blocked: the in-memory flag keeps the demo working for this page load.
  }
}

export function exitDashboardDemo(): void {
  memoryFlag = false;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
