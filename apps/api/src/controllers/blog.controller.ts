import { Request, Response } from "express";
import * as postsService from "../services/blog-posts.service";
import * as taxonomyService from "../services/blog-taxonomy.service";
import { sendSuccess } from "../utils/api-response";
import { BlogOwner, validateBlogCategoryInput, validateBlogPostInput, validateBlogTagInput } from "../utils/blog";
import { serializeBlogCategory, serializeBlogPost, serializeBlogPostSummary, serializeBlogTag } from "../utils/blog-serializers";
import type { BlogPostStatus } from "@turventa/shared";

function ownerFromAgencyAuth(req: Request): BlogOwner {
  return { scope: "agency", acentaId: req.auth!.acentaId };
}

// --- Posts ----------------------------------------------------------------

export async function listPosts(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const page = Number(req.query.page) || 1;
  const pageSize = Number(req.query.pageSize) || 20;
  const status = typeof req.query.status === "string" ? (req.query.status as BlogPostStatus) : undefined;
  const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
  const tagId = typeof req.query.tagId === "string" ? req.query.tagId : undefined;
  const search = typeof req.query.search === "string" ? req.query.search : undefined;

  const result = await postsService.listBlogPosts(owner, { status, categoryId, tagId, search }, page, pageSize);
  sendSuccess(res, {
    items: result.items.map(serializeBlogPostSummary),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  });
}

export async function getPost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const post = await postsService.getBlogPost(owner, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function createPost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogPostInput(req.body);
  const post = await postsService.createBlogPost(owner, req.auth!.sub, input);
  sendSuccess(res, serializeBlogPost(post), 201);
}

export async function updatePost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogPostInput(req.body);
  const post = await postsService.updateBlogPost(owner, req.params.id, input);
  sendSuccess(res, serializeBlogPost(post));
}

export async function deletePost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  await postsService.deleteBlogPost(owner, req.params.id);
  sendSuccess(res, { deleted: true });
}

export async function publishPost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const post = await postsService.publishBlogPost(owner, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function schedulePost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const publishAt = new Date(req.body?.publishAt);
  const post = await postsService.scheduleBlogPost(owner, req.params.id, publishAt);
  sendSuccess(res, serializeBlogPost(post));
}

export async function unpublishPost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const post = await postsService.unpublishBlogPost(owner, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function archivePost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const post = await postsService.archiveBlogPost(owner, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

export async function restorePost(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const post = await postsService.restoreBlogPost(owner, req.params.id);
  sendSuccess(res, serializeBlogPost(post));
}

// --- Categories -------------------------------------------------------

export async function listCategories(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const rows = await taxonomyService.listBlogCategories(owner);
  sendSuccess(res, rows.map(({ category, postCount }) => serializeBlogCategory(category, postCount)));
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogCategoryInput(req.body);
  const category = await taxonomyService.createBlogCategory(owner, input);
  sendSuccess(res, serializeBlogCategory(category), 201);
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogCategoryInput(req.body);
  const category = await taxonomyService.updateBlogCategory(owner, req.params.id, input);
  sendSuccess(res, serializeBlogCategory(category));
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  await taxonomyService.deleteBlogCategory(owner, req.params.id);
  sendSuccess(res, { deleted: true });
}

// --- Tags ---------------------------------------------------------------

export async function listTags(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const rows = await taxonomyService.listBlogTags(owner);
  sendSuccess(res, rows.map(({ tag, postCount }) => serializeBlogTag(tag, postCount)));
}

export async function createTag(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogTagInput(req.body);
  const tag = await taxonomyService.createBlogTag(owner, input);
  sendSuccess(res, serializeBlogTag(tag), 201);
}

export async function updateTag(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  const input = validateBlogTagInput(req.body);
  const tag = await taxonomyService.updateBlogTag(owner, req.params.id, input);
  sendSuccess(res, serializeBlogTag(tag));
}

export async function deleteTag(req: Request, res: Response): Promise<void> {
  const owner = ownerFromAgencyAuth(req);
  await taxonomyService.deleteBlogTag(owner, req.params.id);
  sendSuccess(res, { deleted: true });
}
