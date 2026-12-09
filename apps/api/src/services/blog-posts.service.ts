import { Op, WhereOptions } from "sequelize";
import type { BlogPostStatus } from "@turventa/shared";
import { sequelize } from "../config/database";
import { Agency, BlogCategory, BlogPost, BlogTag } from "../models";
import { getEffectiveLimits } from "./subscriptions.service";
import { AppError } from "../utils/app-error";
import { slugify } from "../utils/slugify";
import { assertValidBlogStatusTransition, BlogOwner, BlogPostInput, ownerWhere } from "../utils/blog";

const CATEGORY_INCLUDE = { model: BlogCategory, as: "category" as const };
const TAGS_INCLUDE = { model: BlogTag, as: "tags" as const, through: { attributes: [] } };

/** Public visibility is always computed at query time from status +
 * published_at, never trusted from the stored status alone — see the
 * migration comment on blog_posts for why. */
function publicVisibilityWhere(): WhereOptions {
  return {
    [Op.or]: [{ status: "published" }, { status: "scheduled", publishedAt: { [Op.lte]: new Date() } }],
  } as WhereOptions;
}

/** Best-effort housekeeping so the dashboard/admin list reflects reality
 * without a background job — see the migration comment. Never required for
 * correctness: public queries always re-derive visibility themselves. */
async function flipDueScheduledPosts(owner: BlogOwner): Promise<void> {
  await BlogPost.update(
    { status: "published" },
    { where: { ...ownerWhere(owner), status: "scheduled", publishedAt: { [Op.lte]: new Date() } } }
  );
}

async function findOwnedPost(owner: BlogOwner, id: string): Promise<BlogPost> {
  const post = await BlogPost.findOne({
    where: { id, ...ownerWhere(owner) },
    include: [CATEGORY_INCLUDE, TAGS_INCLUDE],
  });
  if (!post) throw new AppError("Yazı bulunamadı.", 404);
  return post;
}

async function resolveUniqueSlug(owner: BlogOwner, desired: string, excludePostId?: string): Promise<string> {
  const base = desired || "yazi";
  let candidate = base;
  let suffix = 2;
  // Bounded loop — a pathological number of collisions just stops trying
  // ever-longer suffixes rather than looping forever.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const existing = await BlogPost.findOne({
      where: {
        ...ownerWhere(owner),
        slug: candidate,
        ...(excludePostId ? { id: { [Op.ne]: excludePostId } } : {}),
      },
    });
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new AppError("Benzersiz bir bağlantı (slug) oluşturulamadı.", 500);
}

async function resolveCategory(owner: BlogOwner, categoryId: string | null): Promise<string | null> {
  if (!categoryId) return null;
  const category = await BlogCategory.findOne({ where: { id: categoryId, ...ownerWhere(owner) } });
  if (!category) throw new AppError("Geçersiz kategori.", 422);
  return category.id;
}

async function resolveTagIds(owner: BlogOwner, tagIds: string[]): Promise<string[]> {
  if (tagIds.length === 0) return [];
  const tags = await BlogTag.findAll({ where: { id: { [Op.in]: tagIds }, ...ownerWhere(owner) } });
  return tags.map((t) => t.id);
}

export interface BlogPostListFilters {
  search?: string;
  status?: BlogPostStatus;
  categoryId?: string;
  tagId?: string;
}

const MAX_PAGE_SIZE = 100;

export async function listBlogPosts(owner: BlogOwner, filters: BlogPostListFilters, page: number, pageSize: number) {
  await flipDueScheduledPosts(owner);

  const where: Record<string | symbol, unknown> = { ...ownerWhere(owner) };
  if (filters.status) where.status = filters.status;
  if (filters.categoryId) where.categoryId = filters.categoryId;

  const search = filters.search?.trim();
  if (search) {
    const term = `%${search}%`;
    where[Op.or as unknown as string] = [{ title: { [Op.iLike]: term } }, { excerpt: { [Op.iLike]: term } }];
  }

  const safePage = Math.max(1, Math.floor(page) || 1);
  const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize) || 20));

  const include = filters.tagId
    ? [CATEGORY_INCLUDE, { ...TAGS_INCLUDE, where: { id: filters.tagId }, required: true }]
    : [CATEGORY_INCLUDE, TAGS_INCLUDE];

  const { rows, count } = await BlogPost.findAndCountAll({
    where: where as WhereOptions,
    include,
    order: [["updatedAt", "DESC"]],
    limit: safePageSize,
    offset: (safePage - 1) * safePageSize,
    distinct: true,
  });

  return { items: rows, total: count, page: safePage, pageSize: safePageSize };
}

export async function getBlogPost(owner: BlogOwner, id: string): Promise<BlogPost> {
  await flipDueScheduledPosts(owner);
  return findOwnedPost(owner, id);
}

export async function createBlogPost(owner: BlogOwner, authorId: string | null, input: BlogPostInput): Promise<BlogPost> {
  const slugBase = slugify(input.slug ?? input.title) || slugify(input.title);
  const slug = await resolveUniqueSlug(owner, slugBase);
  const categoryId = await resolveCategory(owner, input.categoryId);
  const tagIds = await resolveTagIds(owner, input.tagIds);

  const post = await sequelize.transaction(async (transaction) => {
    // Platform (corporate) posts have no plan; agency posts count against it.
    if (owner.scope === "agency") {
      await Agency.findByPk(owner.acentaId, { transaction, lock: transaction.LOCK.UPDATE });
      const { maxBlogPosts } = await getEffectiveLimits(owner.acentaId);
      if (maxBlogPosts !== null) {
        const current = await BlogPost.count({ where: { acentaId: owner.acentaId, scope: "agency" }, transaction });
        if (current >= maxBlogPosts) {
          throw new AppError(
            `Paket limitine ulaşıldı: en fazla ${maxBlogPosts} blog yazısı oluşturabilirsiniz. Daha fazla yazı için paketinizi yükseltin.`,
            403
          );
        }
      }
    }
    const created = await BlogPost.create(
      {
        ...ownerWhere(owner),
        authorId,
        categoryId,
        title: input.title,
        slug,
        excerpt: input.excerpt,
        body: input.body,
        coverImageUrl: input.coverImageUrl,
        coverImageAlt: input.coverImageAlt,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        status: "draft",
      },
      { transaction }
    );
    if (tagIds.length > 0) await created.setTags(tagIds, { transaction });
    return created;
  });

  return findOwnedPost(owner, post.id);
}

export async function updateBlogPost(owner: BlogOwner, id: string, input: BlogPostInput): Promise<BlogPost> {
  const post = await findOwnedPost(owner, id);
  const categoryId = await resolveCategory(owner, input.categoryId);
  const tagIds = await resolveTagIds(owner, input.tagIds);

  const desiredSlug = slugify(input.slug ?? input.title) || slugify(input.title);
  let slug = post.slug;
  let previousSlugs = post.previousSlugs;
  if (desiredSlug !== post.slug) {
    slug = await resolveUniqueSlug(owner, desiredSlug, post.id);
    previousSlugs = Array.from(new Set([...post.previousSlugs, post.slug])).slice(-20);
  }

  await sequelize.transaction(async (transaction) => {
    post.title = input.title;
    post.slug = slug;
    post.previousSlugs = previousSlugs;
    post.excerpt = input.excerpt;
    post.body = input.body;
    post.coverImageUrl = input.coverImageUrl;
    post.coverImageAlt = input.coverImageAlt;
    post.seoTitle = input.seoTitle;
    post.seoDescription = input.seoDescription;
    post.categoryId = categoryId;
    await post.save({ transaction });
    await post.setTags(tagIds, { transaction });
  });

  return findOwnedPost(owner, post.id);
}

export async function deleteBlogPost(owner: BlogOwner, id: string): Promise<void> {
  const post = await findOwnedPost(owner, id);
  await post.destroy();
}

async function setStatus(owner: BlogOwner, id: string, to: BlogPostStatus, scheduledAt?: Date): Promise<BlogPost> {
  const post = await findOwnedPost(owner, id);
  assertValidBlogStatusTransition(post.status, to);

  if (to === "scheduled") {
    if (!scheduledAt || Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
      throw new AppError("Planlanan yayın tarihi gelecekte bir zaman olmalıdır.", 422);
    }
    post.publishedAt = scheduledAt;
  } else if (to === "published") {
    post.publishedAt = new Date();
  }

  post.status = to;
  await post.save();
  return post;
}

export const publishBlogPost = (owner: BlogOwner, id: string) => setStatus(owner, id, "published");
export const scheduleBlogPost = (owner: BlogOwner, id: string, scheduledAt: Date) =>
  setStatus(owner, id, "scheduled", scheduledAt);
export const unpublishBlogPost = (owner: BlogOwner, id: string) => setStatus(owner, id, "draft");
export const archiveBlogPost = (owner: BlogOwner, id: string) => setStatus(owner, id, "archived");
export const restoreBlogPost = (owner: BlogOwner, id: string) => setStatus(owner, id, "draft");

// --- Public (unauthenticated) reads -------------------------------------

export interface PublicBlogListFilters {
  search?: string;
  categorySlug?: string;
  tagSlug?: string;
}

export async function listPublicBlogPosts(owner: BlogOwner, filters: PublicBlogListFilters, page: number, pageSize: number) {
  const where: Record<string | symbol, unknown> = { ...ownerWhere(owner), ...publicVisibilityWhere() };

  const search = filters.search?.trim();
  if (search) {
    const term = `%${search}%`;
    where[Op.and as unknown as string] = [
      { [Op.or]: [{ title: { [Op.iLike]: term } }, { excerpt: { [Op.iLike]: term } }] },
    ];
  }

  const include: Record<string, unknown>[] = [CATEGORY_INCLUDE, TAGS_INCLUDE];
  if (filters.categorySlug) {
    include[0] = { ...CATEGORY_INCLUDE, where: { slug: filters.categorySlug }, required: true };
  }
  if (filters.tagSlug) {
    include[1] = { ...TAGS_INCLUDE, where: { slug: filters.tagSlug }, required: true };
  }

  const safePage = Math.max(1, Math.floor(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Math.floor(pageSize) || 10));

  const { rows, count } = await BlogPost.findAndCountAll({
    where: where as WhereOptions,
    include,
    order: [["publishedAt", "DESC"]],
    limit: safePageSize,
    offset: (safePage - 1) * safePageSize,
    distinct: true,
  });

  return { items: rows, total: count, page: safePage, pageSize: safePageSize };
}

export type PublicPostLookup = { kind: "found"; post: BlogPost } | { kind: "redirect"; slug: string } | { kind: "not_found" };

export async function getPublicBlogPostBySlug(owner: BlogOwner, slug: string): Promise<PublicPostLookup> {
  const post = await BlogPost.findOne({
    where: { ...ownerWhere(owner), slug, ...publicVisibilityWhere() },
    include: [CATEGORY_INCLUDE, TAGS_INCLUDE],
  });
  if (post) return { kind: "found", post };

  // Not found under its current slug — check whether this used to be a
  // different, still-visible post's slug, so an old shared/bookmarked/
  // indexed URL keeps working instead of 404ing.
  const redirected = await BlogPost.findOne({
    where: { ...ownerWhere(owner), previousSlugs: { [Op.contains]: [slug] }, ...publicVisibilityWhere() },
  });
  if (redirected) return { kind: "redirect", slug: redirected.slug };

  return { kind: "not_found" };
}

export async function listRelatedPosts(owner: BlogOwner, post: BlogPost, limit = 3): Promise<BlogPost[]> {
  const where: Record<string | symbol, unknown> = {
    ...ownerWhere(owner),
    id: { [Op.ne]: post.id },
    ...publicVisibilityWhere(),
  };
  if (post.categoryId) where.categoryId = post.categoryId;

  const related = await BlogPost.findAll({
    where: where as WhereOptions,
    include: [CATEGORY_INCLUDE, TAGS_INCLUDE],
    order: [["publishedAt", "DESC"]],
    limit,
  });
  if (related.length > 0 || !post.categoryId) return related;

  // No category, or not enough same-category posts — fall back to recency.
  return BlogPost.findAll({
    where: { ...ownerWhere(owner), id: { [Op.ne]: post.id }, ...publicVisibilityWhere() } as WhereOptions,
    include: [CATEGORY_INCLUDE, TAGS_INCLUDE],
    order: [["publishedAt", "DESC"]],
    limit,
  });
}

/** Every published/scheduled-and-due post for this owner, for sitemap
 * generation — id/slug/updatedAt only, no need to hydrate full rows. */
export async function listSitemapEntries(owner: BlogOwner): Promise<Array<{ slug: string; updatedAt: Date }>> {
  const posts = await BlogPost.findAll({
    where: { ...ownerWhere(owner), ...publicVisibilityWhere() } as WhereOptions,
    attributes: ["slug", "updatedAt"],
    order: [["publishedAt", "DESC"]],
  });
  return posts.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt }));
}
