/** The public address of a prospect demo, as the admin copies and sends it. */
export function demoUrl(slug: string): string {
  return `${typeof window === "undefined" ? "" : window.location.origin}/agency/${slug}`;
}
