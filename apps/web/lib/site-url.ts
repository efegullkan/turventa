/** The public, canonical origin this app is served from — used to build
 * canonical URLs, OG URLs and sitemap entries. Falls back to localhost for
 * local development; set NEXT_PUBLIC_SITE_URL in production. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
