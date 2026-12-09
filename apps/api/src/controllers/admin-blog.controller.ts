import { Request, Response } from "express";
import * as postsService from "../services/blog-posts.service";
import * as taxonomyService from "../services/blog-taxonomy.service";
import { sendSuccess } from "../utils/api-response";
import { BlogOwner, validateBlogCategoryInput, validateBlogPostInput, validateBlogTagInput } from "../utils/blog";
import { serializeBlogCategory, serializeBlogPost, serializeBlogPostSummary, serializeBlogTag } from "../utils/blog-serializers";
import type { BlogPostStatus } from "@turventa/shared";

/** TURVENTA's own corporate blog. Every function here operates on the
 * fixed platform owner context, never anything derived from the request
 * body — so there is no code path by which an agency token (which never
 * satisfies requireSuperAdmin in the first place) could reach these, and no
 * way for a request body to redirect a write into an agency's own blog. */
const PLATFORM_OWNER: BlogOwner = { scope: "platform" };

// --- Posts ----------------------------------------------------------------

export async function listPosts(req: Request, res: Response): Promise<void> {
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;
  const status = typeof req.query.status === "string" ? (req.query.status as BlogPostStatus) : undefined;
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const tagId = typeof req.query.tagId === "string" ? req.query.tagId : undefined;
  const search = typeof req.query.search === "string" ? req.query.search : undefined;

  const result = await postsService.listBlogPosts(PLATFORM_OWNER, { status, categoryId, tagId, search }, page, pageSize);
  sendSuccess(res, {
    items: result.items.map(serializeBlogPostSummary),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  });
}

export async function getPost(req: Request, res: Response): Promise<void> {
  const post = await postsService.getBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function createPost(req: Request, res: Response): Promise<void> {
  const input = validateBlogPostInput(req.body);
  const post = await postsService.createBlogPost(PLATFORM_OWNER, req.superAdmin!.id, input);
  sendSuccess(res, serializeBlogPost(post), 201);
}

export async function updatePost(req: Request, res: Response): Promise<void> {
  const input = validateBlogPostInput(req.body);
  const post = await postsService.updateBlogPost(PLATFORM_OWNER, req.params.id, input);
  sendSuccess(res, serializeBlogPost(post));
}

export async function deletePost(req: Request, res: Response): Promise<void> {
  await postsService.deleteBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, { deleted: true });
}

export async function publishPost(req: Request, res: Response): Promise<void> {
  const post = await postsService.publishBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function schedulePost(req: Request, res: Response): Promise<void> {
  const publishAt = new Date(req.body?.publishAt);
  const post = await postsService.scheduleBlogPost(PLATFORM_OWNER, req.params.id, publishAt);
  sendSuccess(res, serializeBlogPost(post));
}

export async function unpublishPost(req: Request, res: Response): Promise<void> {
  const post = await postsService.unpublishBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function archivePost(req: Request, res: Response): Promise<void> {
  const post = await postsService.archiveBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function restorePost(req: Request, res: Response): Promise<void> {
  const post = await postsService.restoreBlogPost(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

// --- Categories -------------------------------------------------------

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const rows = await taxonomyService.listBlogCategories(PLATFORM_OWNER);
  sendSuccess(res, rows.map(({ category, postCount }) => serializeBlogCategory(category, postCount)));
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const input = validateBlogCategoryInput(req.body);
  const category = await taxonomyService.createBlogCategory(PLATFORM_OWNER, input);
  sendSuccess(res, serializeBlogCategory(category), 201);
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  const input = validateBlogCategoryInput(req.body);
  const category = await taxonomyService.updateBlogCategory(PLATFORM_OWNER, req.params.id, input);
  sendSuccess(res, serializeBlogCategory(category));
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  await taxonomyService.deleteBlogCategory(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, { deleted: true });
}

// --- Tags ---------------------------------------------------------------

export async function listTags(_req: Request, res: Response): Promise<void> {
  const rows = await taxonomyService.listBlogTags(PLATFORM_OWNER);
  sendSuccess(res, rows.map(({ tag, postCount }) => serializeBlogTag(tag, postCount)));
}

export async function createTag(req: Request, res: Response): Promise<void> {
  const input = validateBlogTagInput(req.body);
  const tag = await taxonomyService.createBlogTag(PLATFORM_OWNER, input);
  sendSuccess(res, serializeBlogTag(tag), 201);
}

export async function updateTag(req: Request, res: Response): Promise<void> {
  const input = validateBlogTagInput(req.body);
  const tag = await taxonomyService.updateBlogTag(PLATFORM_OWNER, req.params.id, input);
  sendSuccess(res, serializeBlogTag(tag));
}

export async function deleteTag(req: Request, res: Response): Promise<void> {
  await taxonomyService.deleteBlogTag(PLATFORM_OWNER, req.params.id);
  sendSuccess(res, { deleted: true });
}
