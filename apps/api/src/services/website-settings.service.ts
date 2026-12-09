import type { WebsiteDesignDirection, WebsiteSectionDTO, WebsiteSettingsDTO, WebsiteTheme } from "@turventa/shared";
import { sequelize } from "../config/database";
import { Agency, WebsiteNavItem, WebsitePageMeta, WebsiteSection, WebsiteSettings } from "../models";
import { AppError } from "../utils/app-error";
import { applyDesignDirectionPreset, DEFAULT_THEME, validateTheme } from "../utils/website-theme";
import { defaultSectionConfig, getSectionPublishIssue, SECTION_LABELS_TR } from "../utils/website-sections";
import { DEFAULT_SEED_ORDER, SYSTEM_NAV_SEED } from "../utils/website-seeds";
import { ensureWebsiteInitialized } from "./website-bootstrap.service";
import { assertFeatureEnabled } from "./subscriptions.service";

const DESIGN_LOCKED_MESSAGE =
  "Premium Travel ve Adventure Discovery tasarımları mevcut paketinizde yer almıyor. Bu tasarımlar için paketinizi yükseltin.";

/** Modern Travel is on every plan; the other two directions are a paid
 * feature. Staying on a direction you already have is never blocked, so a
 * downgrade can't make the draft impossible to save. */
async function assertDirectionAllowed(
  acentaId: string,
  next: WebsiteDesignDirection,
  current: WebsiteDesignDirection | undefined
): Promise<void> {
  if (next === "modern_travel" || next === current) return;
  await assertFeatureEnabled(acentaId, "premiumDesigns", DESIGN_LOCKED_MESSAGE);
}

function toDraftTheme(settings: WebsiteSettings): WebsiteTheme {
  const stored = settings.draftTheme;
  if (stored && typeof stored === "object" && Object.keys(stored).length > 0) {
    return { ...DEFAULT_THEME, ...stored } as WebsiteTheme;
  }
  return DEFAULT_THEME;
}

export async function getStudioOverview(acentaId: string) {
  const settings = await ensureWebsiteInitialized(acentaId);
  const sections = await WebsiteSection.findAll({ where: { acentaId, pageType: "home" } });

  const missingRequirements: string[] = [];
  for (const section of sections) {
    if (!section.isVisible) continue;
    const issue = getSectionPublishIssue(section.type, section.config as never);
    if (issue) missingRequirements.push(`${SECTION_LABELS_TR[section.type]}: ${issue}`);
  }

  const settingsDto: WebsiteSettingsDTO = {
    status: settings.status,
    theme: toDraftTheme(settings),
    hasUnpublishedChanges:
      settings.publishedAt === null || (settings.lastSavedAt !== null && settings.lastSavedAt > settings.publishedAt),
    lastSavedAt: settings.lastSavedAt ? settings.lastSavedAt.toISOString() : null,
    publishedAt: settings.publishedAt ? settings.publishedAt.toISOString() : null,
    updatedAt: settings.updatedAt.toISOString(),
  };

  return { settings: settingsDto, sectionCount: sections.length, missingRequirements };
}

export async function updateDraftTheme(acentaId: string, input: unknown): Promise<WebsiteTheme> {
  const theme = validateTheme(input);
  const settings = await ensureWebsiteInitialized(acentaId);
  await assertDirectionAllowed(acentaId, theme.designDirection, toDraftTheme(settings).designDirection);
  settings.draftTheme = theme as unknown as Record<string, unknown>;
  settings.lastSavedAt = new Date();
  if (settings.status === "published") settings.status = "draft";
  await settings.save();
  return theme;
}

export async function applyDesignDirection(acentaId: string, direction: WebsiteDesignDirection): Promise<WebsiteTheme> {
  const settings = await ensureWebsiteInitialized(acentaId);
  const current = toDraftTheme(settings);
  await assertDirectionAllowed(acentaId, direction, current.designDirection);
  const updated = applyDesignDirectionPreset(current, direction);
  settings.draftTheme = updated as unknown as Record<string, unknown>;
  settings.lastSavedAt = new Date();
  if (settings.status === "published") settings.status = "draft";
  await settings.save();
  return updated;
}

/**
 * The only function the public site is allowed to call. Reads the frozen
 * published_snapshot; when it's null (never published, or this is a
 * pre-existing agency from before Website Studio existed) it synthesizes an
 * equivalent "default site" snapshot on the fly from DEFAULT_THEME and
 * whatever live sections/nav/pages currently exist — so a brand new agency
 * that hasn't opened the Studio yet still gets the same storefront as
 * before, not a blank page.
 */
export async function getPublicSnapshot(acentaId: string) {
  const settings = await WebsiteSettings.findOne({ where: { acentaId } });

  if (settings?.publishedSnapshot) {
    return settings.publishedSnapshot;
  }

  const [sections, navItems, pageMeta] = await Promise.all([
    WebsiteSection.findAll({ where: { acentaId, pageType: "home" }, order: [["position", "ASC"]] }),
    WebsiteNavItem.findAll({ where: { acentaId }, order: [["position", "ASC"]] }),
    WebsitePageMeta.findAll({ where: { acentaId } }),
  ]);

  // An agency that has never once opened the Website Studio has no rows in
  // any of these tables at all — not a draft, not a publish, nothing.
  // Falling through to an empty `sections: []` here would blank out the
  // storefront for every pre-existing agency (demo account included).
  // Synthesize the same default composition the Studio would otherwise
  // seed on first open, purely in memory, so the public site keeps
  // rendering exactly as it always has.
  if (sections.length === 0) {
    return buildDefaultSnapshot();
  }

  const theme = settings ? toDraftTheme(settings) : DEFAULT_THEME;
  return buildSnapshot(theme, sections, navItems, pageMeta);
}

function buildDefaultSnapshot() {
  return {
    theme: DEFAULT_THEME,
    sections: DEFAULT_SEED_ORDER.map((type, index) => ({
      id: `default-${type}`,
      type,
      position: index,
      isVisible: true,
      config: defaultSectionConfig(type),
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    })),
    navItems: SYSTEM_NAV_SEED.map((item, index) => ({
      id: `default-nav-${index}`,
      label: item.label,
      kind: "page" as const,
      target: item.target,
      position: index,
      isVisible: true,
      isSystem: true,
    })),
    pages: {},
  };
}

function buildSnapshot(
  theme: WebsiteTheme,
  sections: WebsiteSection[],
  navItems: WebsiteNavItem[],
  pageMeta: WebsitePageMeta[]
) {
  return {
    theme,
    sections: sections.map((s) => serializeSection(s)),
    navItems: navItems.map((n) => ({
      id: n.id,
      label: n.label,
      kind: n.kind,
      target: n.target,
      position: n.position,
      isVisible: n.isVisible,
      isSystem: n.isSystem,
    })),
    pages: Object.fromEntries(
      pageMeta.map((p) => [p.pageType, { seoTitle: p.seoTitle, seoDescription: p.seoDescription }])
    ),
  };
}

function serializeSection(section: WebsiteSection): WebsiteSectionDTO {
  return {
    id: section.id,
    type: section.type,
    position: section.position,
    isVisible: section.isVisible,
    config: section.config as never,
    createdAt: section.createdAt.toISOString(),
    updatedAt: section.updatedAt.toISOString(),
  };
}

export async function publishWebsite(acentaId: string) {
  const agency = await Agency.findByPk(acentaId);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);

  const settings = await ensureWebsiteInitialized(acentaId);
  const theme = toDraftTheme(settings);

  const [sections, navItems, pageMeta] = await Promise.all([
    WebsiteSection.findAll({ where: { acentaId, pageType: "home" }, order: [["position", "ASC"]] }),
    WebsiteNavItem.findAll({ where: { acentaId }, order: [["position", "ASC"]] }),
    WebsitePageMeta.findAll({ where: { acentaId } }),
  ]);

  const issues: string[] = [];
  for (const section of sections) {
    if (!section.isVisible) continue;
    const issue = getSectionPublishIssue(section.type, section.config as never);
    if (issue) issues.push(`${SECTION_LABELS_TR[section.type]}: ${issue}`);
  }
  if (issues.length > 0) {
    throw new AppError(`Yayınlanamadı — eksik içerik var: ${issues.join(" ")}`, 422);
  }

  const snapshot = buildSnapshot(theme, sections, navItems, pageMeta);
  const publishedAt = new Date();

  // Transactional: either both the snapshot and status flip together, or
  // neither does — a failure here leaves the previous published_snapshot
  // (and therefore the live public site) completely untouched.
  await sequelize.transaction(async (transaction) => {
    settings.publishedSnapshot = snapshot;
    settings.status = "published";
    settings.publishedAt = publishedAt;
    await settings.save({ transaction });
  });

  return { status: settings.status, publishedAt: publishedAt.toISOString() };
}
