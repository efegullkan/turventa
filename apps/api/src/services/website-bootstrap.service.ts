import { WebsiteSettings } from "../models";
import { DEFAULT_THEME } from "../utils/website-theme";
import { seedDefaultNavItems, seedDefaultPageMeta, seedDefaultSections } from "../utils/website-seeds";

/**
 * Every website-*.service.ts entry point that reads or writes an agency's
 * sections, nav items, page meta or theme calls this first — not just the
 * Studio overview endpoint. Without that, an agency whose first request
 * happened to be `GET /website/sections` (rather than `/website/overview`)
 * would see an empty list instead of the seeded default composition, and
 * `publish` could seed sections mid-publish with defaults the agency never
 * saw or had a chance to fix.
 */
export async function ensureWebsiteInitialized(acentaId: string): Promise<WebsiteSettings> {
  const [settings, created] = await WebsiteSettings.findOrCreate({
    where: { acentaId },
    defaults: { acentaId, draftTheme: DEFAULT_THEME as unknown as Record<string, unknown>, status: "draft" },
  });

  if (created) {
    await Promise.all([
      seedDefaultSections(acentaId),
      seedDefaultNavItems(acentaId),
      seedDefaultPageMeta(acentaId),
    ]);
  }

  return settings;
}
