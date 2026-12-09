/**
 * Slugs an agency may never claim — top-level app routes, infra paths, and a
 * few generically confusing/impersonation-prone words. Agency storefronts
 * live under `/agency/:slug`, so literal routing collisions are limited,
 * but a blocklist is still worth having for clarity and to rule out
 * obviously bad choices (empty-ish values, admin-sounding names, etc.).
 */
import { DEMO_SITE_SLUG_PREFIX } from "@turventa/shared";

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "agency",
  "agencies",
  "dashboard",
  "login",
  "logout",
  "register",
  "about",
  "pricing",
  "features",
  "onboarding",
  "settings",
  "static",
  "public",
  "uploads",
  "assets",
  "images",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "null",
  "undefined",
  "true",
  "false",
  "turventa",
  "turventa-demo",
  "support",
  "help",
  "www",
  "new",
  "edit",
  "delete",
  "test",
]);

export function isReservedSlug(slug: string): boolean {
  const lower = slug.toLowerCase();
  // The /agency/onizleme-* namespace belongs to prospect demo sites.
  return RESERVED_SLUGS.has(lower) || lower.startsWith(DEMO_SITE_SLUG_PREFIX);
}
