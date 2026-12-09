import type { PermissionKey } from "@turventa/shared";

/** What a dashboard area requires. `any` lists permissions of which one is
 * enough; `ownerOnly` areas (team management) are reserved for the agency's
 * main manager. The API enforces the same rules — this is what decides which
 * menu entries and pages the UI offers. */
export interface RouteAccess {
  any?: PermissionKey[];
  ownerOnly?: boolean;
}

// Longest prefix first — the first match wins.
const ROUTE_RULES: { prefix: string; access: RouteAccess }[] = [
  { prefix: "/dashboard/tours/new", access: { any: ["tours.manage"] } },
  { prefix: "/dashboard/tours/", access: { any: ["tours.manage"] } }, // /dashboard/tours/[id]/edit
  { prefix: "/dashboard/tours", access: { any: ["tours.view"] } },
  { prefix: "/dashboard/kategoriler", access: { any: ["tours.view"] } },
  { prefix: "/dashboard/reviews", access: { any: ["tours.view"] } },
  { prefix: "/dashboard/bookings", access: { any: ["bookings.view"] } },
  { prefix: "/dashboard/calendar", access: { any: ["tours.view", "bookings.view"] } },
  { prefix: "/dashboard/customers", access: { any: ["customers.view"] } },
  { prefix: "/dashboard/campaigns/new", access: { any: ["campaigns.manage"] } },
  { prefix: "/dashboard/campaigns", access: { any: ["campaigns.view"] } },
  { prefix: "/dashboard/reports", access: { any: ["reports.view"] } },
  { prefix: "/dashboard/website", access: { any: ["website.manage"] } },
  { prefix: "/dashboard/blog", access: { any: ["blog.manage"] } },
  { prefix: "/dashboard/ekip", access: { ownerOnly: true } },
  { prefix: "/dashboard/plan", access: { ownerOnly: true } },
  { prefix: "/dashboard/domain", access: { ownerOnly: true } },
];

/** Sidebar entries use the same table so a link is never offered for a page
 * the guard would refuse. */
export function getRouteAccess(pathname: string): RouteAccess {
  return ROUTE_RULES.find((rule) => pathname === rule.prefix || pathname.startsWith(rule.prefix))?.access ?? {};
}

export function canAccessRoute(
  pathname: string,
  can: (permission: PermissionKey) => boolean,
  isOwner: boolean
): boolean {
  const access = getRouteAccess(pathname);
  if (access.ownerOnly) return isOwner;
  if (!access.any || access.any.length === 0) return true;
  return access.any.some((permission) => can(permission));
}
