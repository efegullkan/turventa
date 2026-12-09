import { DEMO_SITE_SLUG_PREFIX } from "@turventa/shared";

/** The one reserved slug whose storefront is the built-in showcase ("Örnek
 * Acente"). Like every prospect demo (slugs starting with the demo prefix,
 * prepared from the admin panel) it is built from code: nothing is read from or
 * written to a tenant's data, and the API refuses to let any real agency
 * register either kind of slug (reserved-slugs.ts). */
export const DEMO_SLUG = "turventa-demo";

export function isDemoSlug(slug: string | undefined | null): boolean {
  if (!slug) return false;
  return slug === DEMO_SLUG || slug.startsWith(DEMO_SITE_SLUG_PREFIX);
}

/** Cookie holding the visitor's live theme experiments on a demo site. Each demo
 * has its own, so trying colours on one never leaks into another. */
export function demoCustomizationCookie(slug: string): string {
  return slug === DEMO_SLUG ? "tv_demo_theme" : `tv_demo_theme_${slug.replace(/[^a-z0-9-]/gi, "")}`;
}
