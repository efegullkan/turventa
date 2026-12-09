import { Request, Response } from "express";
import * as settingsService from "../services/website-settings.service";
import * as sectionsService from "../services/website-sections.service";
import * as navService from "../services/website-nav.service";
import * as pagesService from "../services/website-pages.service";
import * as assetsService from "../services/assets.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import {
  serializeAsset,
  serializeWebsiteNavItem,
  serializeWebsitePageMeta,
  serializeWebsiteSection,
} from "../utils/serializers";

// --- Studio overview / theme / publish ---------------------------------

export async function getOverview(req: Request, res: Response): Promise<void> {
  const data = await settingsService.getStudioOverview(req.auth!.acentaId);
  sendSuccess(res, data);
}

export async function updateTheme(req: Request, res: Response): Promise<void> {
  const theme = await settingsService.updateDraftTheme(req.auth!.acentaId, req.body);
  sendSuccess(res, theme);
}

export async function setDesignDirection(req: Request, res: Response): Promise<void> {
  const direction = req.body?.designDirection;
  if (direction !== "premium_travel" && direction !== "modern_travel" && direction !== "adventure_discovery") {
    throw new AppError("Geçersiz tasarım yönü.", 422);
  }
  const theme = await settingsService.applyDesignDirection(req.auth!.acentaId, direction);
  sendSuccess(res, theme);
}

export async function publish(req: Request, res: Response): Promise<void> {
  const result = await settingsService.publishWebsite(req.auth!.acentaId);
  sendSuccess(res, result);
}

export async function getPreview(req: Request, res: Response): Promise<void> {
  // Draft preview is intentionally served only from this authenticated
  // endpoint — never from a guessable public URL — by reading the live
  // draft tables directly instead of the published snapshot.
  const acentaId = req.auth!.acentaId;
  const [theme, sections, navItems, pageMeta] = await Promise.all([
    settingsService.getStudioOverview(acentaId).then((o) => o.settings.theme),
    sectionsService.listSections(acentaId),
    navService.listNavItems(acentaId),
    pagesService.listPageMeta(acentaId),
  ]);

  sendSuccess(res, {
    theme,
    sections: sections.map(serializeWebsiteSection),
    navItems: navItems.map(serializeWebsiteNavItem),
    pages: Object.fromEntries(pageMeta.map((p) => [p.pageType, serializeWebsitePageMeta(p)])),
  });
}

// --- Sections ------------------------------------------------------------

export async function listSections(req: Request, res: Response): Promise<void> {
  const sections = await sectionsService.listSections(req.auth!.acentaId);
  sendSuccess(res, sections.map(serializeWebsiteSection));
}

export async function addSection(req: Request, res: Response): Promise<void> {
  const section = await sectionsService.addSection(req.auth!.acentaId, req.body?.type);
  sendSuccess(res, serializeWebsiteSection(section), 201);
}

export async function updateSection(req: Request, res: Response): Promise<void> {
  const section = await sectionsService.updateSectionConfig(req.auth!.acentaId, req.params.id, req.body?.config);
  sendSuccess(res, serializeWebsiteSection(section));
}

export async function setSectionVisibility(req: Request, res: Response): Promise<void> {
  const section = await sectionsService.setSectionVisibility(
    req.auth!.acentaId,
    req.params.id,
    Boolean(req.body?.isVisible)
  );
  sendSuccess(res, serializeWebsiteSection(section));
}

export async function deleteSection(req: Request, res: Response): Promise<void> {
  await sectionsService.deleteSection(req.auth!.acentaId, req.params.id);
  sendSuccess(res, { deleted: true });
}

export async function duplicateSection(req: Request, res: Response): Promise<void> {
  const section = await sectionsService.duplicateSection(req.auth!.acentaId, req.params.id);
  sendSuccess(res, serializeWebsiteSection(section), 201);
}

export async function reorderSections(req: Request, res: Response): Promise<void> {
  const sections = await sectionsService.reorderSections(req.auth!.acentaId, req.body?.orderedIds);
  sendSuccess(res, sections.map(serializeWebsiteSection));
}

// --- Navigation ------------------------------------------------------------

export async function listNavItems(req: Request, res: Response): Promise<void> {
  const items = await navService.listNavItems(req.auth!.acentaId);
  sendSuccess(res, items.map(serializeWebsiteNavItem));
}

export async function addNavItem(req: Request, res: Response): Promise<void> {
  const item = await navService.addNavItem(req.auth!.acentaId, req.body);
  sendSuccess(res, serializeWebsiteNavItem(item), 201);
}

export async function updateNavItem(req: Request, res: Response): Promise<void> {
  const item = await navService.updateNavItem(req.auth!.acentaId, req.params.id, req.body);
  sendSuccess(res, serializeWebsiteNavItem(item));
}

export async function setNavItemVisibility(req: Request, res: Response): Promise<void> {
  const item = await navService.setNavItemVisibility(req.auth!.acentaId, req.params.id, Boolean(req.body?.isVisible));
  sendSuccess(res, serializeWebsiteNavItem(item));
}

export async function deleteNavItem(req: Request, res: Response): Promise<void> {
  await navService.deleteNavItem(req.auth!.acentaId, req.params.id);
  sendSuccess(res, { deleted: true });
}

export async function reorderNavItems(req: Request, res: Response): Promise<void> {
  const items = await navService.reorderNavItems(req.auth!.acentaId, req.body?.orderedIds);
  sendSuccess(res, items.map(serializeWebsiteNavItem));
}

// --- Page SEO meta ---------------------------------------------------------

export async function listPageMeta(req: Request, res: Response): Promise<void> {
  const pages = await pagesService.listPageMeta(req.auth!.acentaId);
  sendSuccess(res, pages.map(serializeWebsitePageMeta));
}

export async function updatePageMeta(req: Request, res: Response): Promise<void> {
  const meta = await pagesService.updatePageMeta(req.auth!.acentaId, req.params.pageType, req.body);
  sendSuccess(res, serializeWebsitePageMeta(meta));
}

// --- Media library -----------------------------------------------------

export async function listAssets(req: Request, res: Response): Promise<void> {
  const assets = await assetsService.listAssets(req.auth!.acentaId);
  sendSuccess(res, assets.map(serializeAsset));
}

export async function updateAsset(req: Request, res: Response): Promise<void> {
  const asset = await assetsService.updateAssetAltText(req.auth!.acentaId, req.params.id, req.body?.altText ?? null);
  sendSuccess(res, serializeAsset(asset));
}

export async function deleteAsset(req: Request, res: Response): Promise<void> {
  await assetsService.deleteAsset(req.auth!.acentaId, req.params.id);
  sendSuccess(res, { deleted: true });
}
