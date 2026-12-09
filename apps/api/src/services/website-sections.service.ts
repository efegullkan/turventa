import type { WebsiteSectionType } from "@turventa/shared";
import { sequelize } from "../config/database";
import { WebsiteSection } from "../models";
import { AppError } from "../utils/app-error";
import { defaultSectionConfig, SECTION_TYPES, validateSectionConfig } from "../utils/website-sections";
import { ensureWebsiteInitialized } from "./website-bootstrap.service";

export async function listSections(acentaId: string): Promise<WebsiteSection[]> {
  await ensureWebsiteInitialized(acentaId);
  return WebsiteSection.findAll({ where: { acentaId, pageType: "home" }, order: [["position", "ASC"]] });
}

export async function addSection(acentaId: string, type: unknown): Promise<WebsiteSection> {
  await ensureWebsiteInitialized(acentaId);
  if (typeof type !== "string" || !SECTION_TYPES.includes(type as WebsiteSectionType)) {
    throw new AppError("Geçersiz bölüm türü.", 422);
  }
  const sectionType = type as WebsiteSectionType;

  const maxPosition = (await WebsiteSection.max("position", {
    where: { acentaId, pageType: "home" },
  })) as number | null;

  return WebsiteSection.create({
    acentaId,
    pageType: "home",
    type: sectionType,
    position: (maxPosition ?? -1) + 1,
    isVisible: true,
    config: defaultSectionConfig(sectionType) as unknown as Record<string, unknown>,
  });
}

async function findOwnedSection(acentaId: string, sectionId: string): Promise<WebsiteSection> {
  const section = await WebsiteSection.findOne({ where: { id: sectionId, acentaId } });
  if (!section) throw new AppError("Bölüm bulunamadı.", 404);
  return section;
}

export async function updateSectionConfig(acentaId: string, sectionId: string, config: unknown): Promise<WebsiteSection> {
  const section = await findOwnedSection(acentaId, sectionId);
  section.config = validateSectionConfig(section.type, config) as unknown as Record<string, unknown>;
  await section.save();
  return section;
}

export async function setSectionVisibility(acentaId: string, sectionId: string, isVisible: boolean): Promise<WebsiteSection> {
  const section = await findOwnedSection(acentaId, sectionId);
  section.isVisible = isVisible;
  await section.save();
  return section;
}

export async function deleteSection(acentaId: string, sectionId: string): Promise<void> {
  const section = await findOwnedSection(acentaId, sectionId);
  await section.destroy();
}

export async function duplicateSection(acentaId: string, sectionId: string): Promise<WebsiteSection> {
  const section = await findOwnedSection(acentaId, sectionId);
  const maxPosition = (await WebsiteSection.max("position", {
    where: { acentaId, pageType: "home" },
  })) as number | null;

  return WebsiteSection.create({
    acentaId,
    pageType: "home",
    type: section.type,
    position: (maxPosition ?? -1) + 1,
    isVisible: section.isVisible,
    config: section.config,
  });
}

/** Re-sequences positions from a client-supplied ordered list of section
 * ids. Every id must already belong to this agency's home page — any id
 * that doesn't is silently ignored rather than trusted, and any of the
 * agency's own sections missing from the list keep their relative order
 * appended at the end (defensive: a malformed request can't lose a
 * section, only fail to move it). */
export async function reorderSections(acentaId: string, orderedIds: unknown): Promise<WebsiteSection[]> {
  if (!Array.isArray(orderedIds) || orderedIds.some((id) => typeof id !== "string")) {
    throw new AppError("Geçersiz sıralama verisi.", 422);
  }

  const existing = await WebsiteSection.findAll({ where: { acentaId, pageType: "home" }, order: [["position", "ASC"]] });
  const existingIds = new Set(existing.map((s) => s.id));
  const validOrder = (orderedIds as string[]).filter((id) => existingIds.has(id));
  const remaining = existing.map((s) => s.id).filter((id) => !validOrder.includes(id));
  const finalOrder = [...validOrder, ...remaining];

  // Sequential, not Promise.all — a transaction holds one dedicated
  // connection, and firing concurrent queries down it is deprecated
  // (and unsafe) rather than actually parallel.
  await sequelize.transaction(async (transaction) => {
    for (const [index, id] of finalOrder.entries()) {
      await WebsiteSection.update({ position: index }, { where: { id, acentaId }, transaction });
    }
  });

  return listSections(acentaId);
}
