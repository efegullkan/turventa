import { sequelize } from "../config/database";
import { WebsiteNavItem } from "../models";
import type { WebsiteNavItemKind } from "@turventa/shared";
import { AppError } from "../utils/app-error";
import { ensureWebsiteInitialized } from "./website-bootstrap.service";

export async function listNavItems(acentaId: string): Promise<WebsiteNavItem[]> {
  await ensureWebsiteInitialized(acentaId);
  return WebsiteNavItem.findAll({ where: { acentaId }, order: [["position", "ASC"]] });
}

/** Blocks javascript:, data: and any other non-http(s) scheme, and requires
 * internal links to be site-relative (start with "/"). This is the only
 * thing standing between an agency's nav editor and a stored-XSS-style
 * "link" that executes script when clicked. */
function isSafeTarget(kind: WebsiteNavItemKind, target: string): boolean {
  if (!target.trim()) return false;
  if (kind === "page") return target.startsWith("/");
  return /^https:\/\/[^\s]+$/i.test(target) || /^http:\/\/[^\s]+$/i.test(target);
}

interface NavItemInput {
  label: string;
  kind: WebsiteNavItemKind;
  target: string;
}

function validateInput(input: unknown): NavItemInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 60) : "";
  const kind: WebsiteNavItemKind = raw.kind === "external" ? "external" : "page";
  const target = typeof raw.target === "string" ? raw.target.trim().slice(0, 500) : "";

  if (!label) throw new AppError("Menü etiketi zorunludur.", 422);
  if (!isSafeTarget(kind, target)) {
    throw new AppError(
      kind === "page"
        ? "İç bağlantılar \"/\" ile başlamalıdır."
        : "Harici bağlantılar http:// veya https:// ile başlamalıdır.",
      422
    );
  }

  return { label, kind, target };
}

export async function addNavItem(acentaId: string, input: unknown): Promise<WebsiteNavItem> {
  await ensureWebsiteInitialized(acentaId);
  const clean = validateInput(input);
  const maxPosition = (await WebsiteNavItem.max("position", { where: { acentaId } })) as number | null;

  return WebsiteNavItem.create({
    acentaId,
    label: clean.label,
    kind: clean.kind,
    target: clean.target,
    position: (maxPosition ?? -1) + 1,
    isVisible: true,
    isSystem: false,
  });
}

async function findOwnedNavItem(acentaId: string, itemId: string): Promise<WebsiteNavItem> {
  const item = await WebsiteNavItem.findOne({ where: { id: itemId, acentaId } });
  if (!item) throw new AppError("Menü öğesi bulunamadı.", 404);
  return item;
}

export async function updateNavItem(acentaId: string, itemId: string, input: unknown): Promise<WebsiteNavItem> {
  const item = await findOwnedNavItem(acentaId, itemId);
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;

  // System items keep their target (the underlying page it points to never
  // changes) — only the label and visibility can be customized.
  if (item.isSystem) {
    const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 60) : item.label;
    if (!label) throw new AppError("Menü etiketi zorunludur.", 422);
    item.label = label;
  } else {
    const clean = validateInput({ ...raw, kind: item.kind });
    item.label = clean.label;
    item.target = clean.target;
  }

  await item.save();
  return item;
}

export async function setNavItemVisibility(acentaId: string, itemId: string, isVisible: boolean): Promise<WebsiteNavItem> {
  const item = await findOwnedNavItem(acentaId, itemId);
  item.isVisible = isVisible;
  await item.save();
  return item;
}

export async function deleteNavItem(acentaId: string, itemId: string): Promise<void> {
  const item = await findOwnedNavItem(acentaId, itemId);
  if (item.isSystem) {
    throw new AppError("Sistem menü öğeleri silinemez — bunun yerine gizleyebilirsiniz.", 409);
  }
  await item.destroy();
}

export async function reorderNavItems(acentaId: string, orderedIds: unknown): Promise<WebsiteNavItem[]> {
  if (!Array.isArray(orderedIds) || orderedIds.some((id) => typeof id !== "string")) {
    throw new AppError("Geçersiz sıralama verisi.", 422);
  }

  const existing = await WebsiteNavItem.findAll({ where: { acentaId }, order: [["position", "ASC"]] });
  const existingIds = new Set(existing.map((n) => n.id));
  const validOrder = (orderedIds as string[]).filter((id) => existingIds.has(id));
  const remaining = existing.map((n) => n.id).filter((id) => !validOrder.includes(id));
  const finalOrder = [...validOrder, ...remaining];

  await sequelize.transaction(async (transaction) => {
    for (const [index, id] of finalOrder.entries()) {
      await WebsiteNavItem.update({ position: index }, { where: { id, acentaId }, transaction });
    }
  });

  return listNavItems(acentaId);
}
