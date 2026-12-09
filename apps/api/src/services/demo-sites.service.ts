import type { DemoSiteDTO, DemoSiteInput, PublicDemoSiteDTO, WebsiteDesignDirection } from "@turventa/shared";
import { DEMO_CATEGORIES, DEMO_SITE_SLUG_PREFIX } from "@turventa/shared";
import { DemoSite } from "../models/demo-site.model";
import type { SuperAdmin } from "../models/super-admin.model";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { recordAuditLog } from "./audit-log.service";

const DIRECTIONS: WebsiteDesignDirection[] = ["premium_travel", "modern_travel", "adventure_discovery"];
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const LOGO_DATA_PATTERN = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
const MAX_LOGO_LENGTH = 400_000;

function text(value: unknown, max: number, label: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new AppError(`${label} geçersiz.`, 422);
  const trimmed = value.trim();
  if (trimmed === "") return null;
  if (trimmed.length > max) throw new AppError(`${label} en fazla ${max} karakter olabilir.`, 422);
  return trimmed;
}

function color(value: unknown, label: string): string {
  if (typeof value !== "string" || !COLOR_PATTERN.test(value.trim())) {
    throw new AppError(`${label} #RRGGBB biçiminde olmalıdır.`, 422);
  }
  return value.trim().toUpperCase();
}

function logo(value: unknown): string | null {
  const raw = text(value, MAX_LOGO_LENGTH, "Logo");
  if (!raw) return null;
  if (raw.startsWith("https://") || LOGO_DATA_PATTERN.test(raw)) return raw;
  throw new AppError("Logo bir PNG, JPG, WebP, SVG dosyası ya da https bağlantısı olmalıdır.", 422);
}

function phone(value: unknown): string | null {
  const raw = text(value, 40, "Telefon");
  if (!raw) return null;
  if (!/^[0-9 +()\-.]+$/.test(raw) || raw.replace(/\D/g, "").length < 7) {
    throw new AppError("Telefon numarası geçerli değil.", 422);
  }
  return raw;
}

function email(value: unknown): string | null {
  const raw = text(value, 160, "E-posta");
  if (!raw) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) throw new AppError("E-posta adresi geçerli değil.", 422);
  return raw;
}

/** "@anadolu", "anadolu" and "https://instagram.com/anadolu/" all become the same profile link. */
function profileUrl(value: unknown, host: string, label: string): string | null {
  const raw = text(value, 255, label);
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new AppError(`${label} bağlantısı geçerli değil.`, 422);
    }
    return url.toString();
  }
  if (raw.toLowerCase().includes(host)) return `https://${raw.replace(/^\/+/, "")}`;
  const handle = raw.replace(/^@/, "").trim();
  if (!/^[A-Za-z0-9._-]+$/.test(handle)) throw new AppError(`${label} kullanıcı adı geçerli değil.`, 422);
  return `https://www.${host}/${handle}`;
}

function website(value: unknown): string | null {
  const raw = text(value, 255, "Web sitesi");
  if (!raw) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withScheme).toString();
  } catch {
    throw new AppError("Web sitesi adresi geçerli değil.", 422);
  }
}

function parseInput(body: Partial<Record<keyof DemoSiteInput, unknown>>) {
  const name = text(body.name, 120, "Firma adı");
  if (!name || name.length < 2) throw new AppError("Firma adını giriniz.", 422);
  const categoryId = typeof body.categoryId === "string" ? body.categoryId : "";
  if (!DEMO_CATEGORIES.some((category) => category.id === categoryId)) {
    throw new AppError("Geçerli bir kategori seçiniz.", 422);
  }
  const direction = body.designDirection as WebsiteDesignDirection;
  if (!DIRECTIONS.includes(direction)) throw new AppError("Geçerli bir tasarım yönü seçiniz.", 422);

  return {
    name,
    categoryId,
    tagline: text(body.tagline, 200, "Slogan"),
    description: text(body.description, 2000, "Hakkında metni"),
    logoUrl: logo(body.logoUrl),
    phone: phone(body.phone),
    email: email(body.email),
    address: text(body.address, 255, "Adres"),
    city: text(body.city, 80, "Şehir"),
    instagramUrl: profileUrl(body.instagram, "instagram.com", "Instagram"),
    facebookUrl: profileUrl(body.facebook, "facebook.com", "Facebook"),
    websiteUrl: website(body.website),
    primaryColor: color(body.primaryColor, "Ana renk"),
    secondaryColor: color(body.secondaryColor, "İkincil renk"),
    accentColor: color(body.accentColor, "Vurgu rengi"),
    designDirection: direction,
    note: text(body.note, 2000, "Not"),
  };
}

function toPublic(demo: DemoSite): PublicDemoSiteDTO {
  return {
    slug: demo.slug,
    name: demo.name,
    categoryId: demo.categoryId,
    tagline: demo.tagline,
    description: demo.description,
    logoUrl: demo.logoUrl,
    phone: demo.phone,
    email: demo.email,
    address: demo.address,
    city: demo.city,
    instagramUrl: demo.instagramUrl,
    facebookUrl: demo.facebookUrl,
    websiteUrl: demo.websiteUrl,
    primaryColor: demo.primaryColor,
    secondaryColor: demo.secondaryColor,
    accentColor: demo.accentColor,
    designDirection: demo.designDirection,
  };
}

function toAdmin(demo: DemoSite): DemoSiteDTO {
  return { ...toPublic(demo), id: demo.id, note: demo.note, createdAt: demo.createdAt.toISOString(), updatedAt: demo.updatedAt.toISOString() };
}

async function uniqueSlug(name: string): Promise<string> {
  const base = `${DEMO_SITE_SLUG_PREFIX}${slugify(name) || "acente"}`.slice(0, 110);
  let slug = base;
  for (let suffix = 1; await DemoSite.findOne({ where: { slug } }); suffix += 1) {
    slug = `${base}-${suffix}`;
  }
  return slug;
}

export async function listDemoSites(): Promise<DemoSiteDTO[]> {
  const demos = await DemoSite.findAll({ order: [["createdAt", "DESC"]] });
  return demos.map(toAdmin);
}

export async function getDemoSite(id: string): Promise<DemoSiteDTO> {
  const demo = await DemoSite.findByPk(id);
  if (!demo) throw new AppError("Demo bulunamadı.", 404);
  return toAdmin(demo);
}

export async function createDemoSite(body: Record<string, unknown>, admin: SuperAdmin): Promise<DemoSiteDTO> {
  const input = parseInput(body);
  const demo = await DemoSite.create({ ...input, slug: await uniqueSlug(input.name) });
  await recordAuditLog({
    admin,
    action: "demo.create",
    targetType: "demo",
    targetId: demo.id,
    changes: { name: demo.name, slug: demo.slug, categoryId: demo.categoryId },
  });
  return toAdmin(demo);
}

/** The link (slug) never changes after creation, so a URL already sent to the prospect keeps working. */
export async function updateDemoSite(id: string, body: Record<string, unknown>, admin: SuperAdmin): Promise<DemoSiteDTO> {
  const demo = await DemoSite.findByPk(id);
  if (!demo) throw new AppError("Demo bulunamadı.", 404);
  const input = parseInput(body);
  const before = { name: demo.name, categoryId: demo.categoryId };
  await demo.update(input);
  await recordAuditLog({
    admin,
    action: "demo.update",
    targetType: "demo",
    targetId: demo.id,
    changes: { before, after: { name: demo.name, categoryId: demo.categoryId } },
  });
  return toAdmin(demo);
}

export async function deleteDemoSite(id: string, admin: SuperAdmin): Promise<void> {
  const demo = await DemoSite.findByPk(id);
  if (!demo) throw new AppError("Demo bulunamadı.", 404);
  const summary = { name: demo.name, slug: demo.slug, categoryId: demo.categoryId };
  await demo.destroy();
  await recordAuditLog({ admin, action: "demo.delete", targetType: "demo", targetId: id, changes: summary });
}

/** What the public storefront reads. Only slugs in the demo namespace are served. */
export async function getPublicDemoSite(slug: string): Promise<PublicDemoSiteDTO> {
  if (!slug.startsWith(DEMO_SITE_SLUG_PREFIX)) throw new AppError("Demo bulunamadı.", 404);
  const demo = await DemoSite.findOne({ where: { slug } });
  if (!demo) throw new AppError("Demo bulunamadı.", 404);
  return toPublic(demo);
}
