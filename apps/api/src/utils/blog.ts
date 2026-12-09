import sanitizeHtml from "sanitize-html";
import type { BlogPostStatus, BlogScope } from "@turventa/shared";
import { AppError } from "./app-error";
import { slugify } from "./slugify";

/** Context every blog service function receives instead of trusting any
 * client-supplied scope/acentaId/role field. Built exclusively from
 * `req.auth` (agency middleware) or `req.superAdmin` (admin middleware) in
 * the controllers — never from `req.body` or `req.query`. */
export type BlogOwner = { scope: "agency"; acentaId: string } | { scope: "platform" };

export function ownerWhere(owner: BlogOwner): { scope: BlogScope; acentaId: string | null } {
  return owner.scope === "agency" ? { scope: "agency", acentaId: owner.acentaId } : { scope: "platform", acentaId: null };
}

function str(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function nullableStr(value: unknown, maxLength: number): string | null {
  const trimmed = str(value, maxLength);
  return trimmed || null;
}

function isUploadedImageUrl(value: unknown): value is string | null {
  if (value === null || value === undefined) return true;
  return typeof value === "string" && value.includes("/uploads/");
}

const MAX_BODY_LENGTH = 50_000;

/** Strips every HTML tag from the body before it's ever stored. The body is
 * authored and rendered as Markdown (never as raw HTML) — react-markdown on
 * the client only turns Markdown syntax into elements and never executes
 * literal HTML the author typed, but this still runs server-side as a
 * second, independent layer so a direct API call (bypassing the dashboard
 * entirely) can't smuggle a <script>/<iframe>/onerror= payload into
 * storage in the first place. allowedTags: [] removes every tag while
 * leaving the surrounding Markdown-valid text (**bold**, # heading, etc.)
 * untouched, since none of that relies on angle brackets. */
function sanitizeBody(value: unknown): string {
  const raw = typeof value === "string" ? value.slice(0, MAX_BODY_LENGTH) : "";
  return sanitizeHtml(raw, { allowedTags: [], allowedAttributes: {} });
}

export interface BlogPostInput {
  title: string;
  slug: string | null;
  excerpt: string | null;
  body: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string | null;
  tagIds: string[];
}

/** Validates and normalizes a create/update payload for a blog post.
 * Rebuilds a fresh object from only known fields — the input is never
 * spread through as-is. `slug` is allowed to come back null when the
 * caller passed nothing usable, so the service layer can fall back to
 * slugifying the title. */
export function validateBlogPostInput(input: unknown): BlogPostInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;

  const title = str(raw.title, 200);
  if (!title) throw new AppError("Başlık zorunludur.", 422);

  const coverImageUrl = raw.coverImageUrl;
  if (!isUploadedImageUrl(coverImageUrl)) throw new AppError("Geçersiz kapak görseli.", 422);

  const slugInput = typeof raw.slug === "string" ? slugify(raw.slug) : "";

  const tagIds = Array.isArray(raw.tagIds)
    ? raw.tagIds.filter((id): id is string => typeof id === "string").slice(0, 10)
    : [];

  return {
    title,
    slug: slugInput || null,
    excerpt: nullableStr(raw.excerpt, 500),
    body: sanitizeBody(raw.body),
    coverImageUrl: (coverImageUrl as string | null) ?? null,
    coverImageAlt: nullableStr(raw.coverImageAlt, 200),
    seoTitle: nullableStr(raw.seoTitle, 70),
    seoDescription: nullableStr(raw.seoDescription, 200),
    categoryId: typeof raw.categoryId === "string" ? raw.categoryId : null,
    tagIds,
  };
}

export interface BlogTaxonomyInput {
  name: string;
  slug: string | null;
  description: string | null;
}

export function validateBlogCategoryInput(input: unknown): BlogTaxonomyInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const name = str(raw.name, 100);
  if (!name) throw new AppError("Kategori adı zorunludur.", 422);
  const slugInput = typeof raw.slug === "string" ? slugify(raw.slug) : "";
  return { name, slug: slugInput || null, description: nullableStr(raw.description, 300) };
}

export function validateBlogTagInput(input: unknown): { name: string; slug: string | null } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const name = str(raw.name, 60);
  if (!name) throw new AppError("Etiket adı zorunludur.", 422);
  const slugInput = typeof raw.slug === "string" ? slugify(raw.slug) : "";
  return { name, slug: slugInput || null };
}

/** Centralized, explicit state machine for the post lifecycle — mirrors the
 * same pattern used for booking/subscription status elsewhere in this
 * codebase rather than allowing an arbitrary status write. */
const ALLOWED_STATUS_TRANSITIONS: Record<BlogPostStatus, BlogPostStatus[]> = {
  draft: ["scheduled", "published"],
  scheduled: ["draft", "published"],
  published: ["draft", "archived"],
  archived: ["draft"],
};

export const BLOG_STATUS_LABELS_TR: Record<BlogPostStatus, string> = {
  draft: "Taslak",
  scheduled: "Planlandı",
  published: "Yayımlandı",
  archived: "Arşivlendi",
};

export function assertValidBlogStatusTransition(from: BlogPostStatus, to: BlogPostStatus): void {
  if (from === to) return;
  const allowed = ALLOWED_STATUS_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `"${BLOG_STATUS_LABELS_TR[from]}" durumundaki bir yazı doğrudan "${BLOG_STATUS_LABELS_TR[to]}" durumuna geçemez.`,
      409
    );
  }
}

const WORDS_PER_MINUTE = 200;

export function computeReadMinutes(body: string): number {
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE));
}
