import { Request, Response } from "express";
import * as postsService from "../services/blog-posts.service";
import * as taxonomyService from "../services/blog-taxonomy.service";
import { findPublicBySlug } from "../services/agencies.service";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { BlogOwner } from "../utils/blog";
import { serializeBlogCategory, serializeBlogPost, serializeBlogPostSummary, serializeBlogTag } from "../utils/blog-serializers";

const PLATFORM_OWNER: BlogOwner = { scope: "platform" };

async function ownerFromAgencySlug(agencySlug: string): Promise<BlogOwner> {
  const agency = await findPublicBySlug(agencySlug);
  if (!agency) throw new AppError("Acente bulunamadı.", 404);
  return { scope: "agency", acentaId: agency.id };
}

function parseListQuery(req: Request) {
  return {
    page: Number(req.query.page) || 1,
    pageSize: Number(req.query.pageSize) || 10,
    search: typeof req.query.search === "string" ? req.query.search : undefined,
    categorySlug: typeof req.query.category === "string" ? req.query.category : undefined,
    tagSlug: typeof req.query.tag === "string" ? req.query.tag : undefined,
  };
}

async function listPosts(owner: BlogOwner, req: Request, res: Response): Promise<void> {
  const { page, pageSize, ...filters } = parseListQuery(req);
  const result = await postsService.listPublicBlogPosts(owner, filters, page, pageSize);
  sendSuccess(res, {
    items: result.items.map(serializeBlogPostSummary),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
  });
}

async function getPost(owner: BlogOwner, slug: string, res: Response): Promise<void> {
  const lookup = await postsService.getPublicBlogPostBySlug(owner, slug);
  if (lookup.kind === "not_found") throw new AppError("Yazı bulunamadı.", 404);
  if (lookup.kind === "redirect") {
    sendSuccess(res, { redirect: lookup.slug });
    return;
  }
  const related = await postsService.listRelatedPosts(owner, lookup.post);
  sendSuccess(res, { post: serializeBlogPost(lookup.post), related: related.map(serializeBlogPostSummary) });
}

async function listCategories(owner: BlogOwner, res: Response): Promise<void> {
  const rows = await taxonomyService.listBlogCategories(owner);
  sendSuccess(
    res,
    rows.filter((r) => r.postCount > 0).map(({ category, postCount }) => serializeBlogCategory(category, postCount))
  );
}

async function listTags(owner: BlogOwner, res: Response): Promise<void> {
  const rows = await taxonomyService.listBlogTags(owner);
  sendSuccess(
    res,
    rows.filter((r) => r.postCount > 0).map(({ tag, postCount }) => serializeBlogTag(tag, postCount))
  );
}

async function sitemapEntries(owner: BlogOwner, res: Response): Promise<void> {
  const entries = await postsService.listSitemapEntries(owner);
  sendSuccess(
    res,
    entries.map((e) => ({ slug: e.slug, updatedAt: e.updatedAt.toISOString() }))
  );
}

// --- Agency blog (public) -------------------------------------------------

export async function listAgencyPosts(req: Request, res: Response): Promise<void> {
  const owner = await ownerFromAgencySlug(req.params.agencySlug);
  await listPosts(owner, req, res);
}

export async function getAgencyPost(req: Request, res: Response): Promise<void> {
  const owner = await ownerFromAgencySlug(req.params.agencySlug);
  await getPost(owner, req.params.postSlug, res);
}

export async function listAgencyCategories(req: Request, res: Response): Promise<void> {
  const owner = await ownerFromAgencySlug(req.params.agencySlug);
  await listCategories(owner, res);
}

export async function listAgencyTags(req: Request, res: Response): Promise<void> {
  const owner = await ownerFromAgencySlug(req.params.agencySlug);
  await listTags(owner, res);
}

export async function agencySitemapEntries(req: Request, res: Response): Promise<void> {
  const owner = await ownerFromAgencySlug(req.params.agencySlug);
  await sitemapEntries(owner, res);
}

// --- TURVENTA corporate blog (public) -------------------------------------

export async function listCorporatePosts(req: Request, res: Response): Promise<void> {
  await listPosts(PLATFORM_OWNER, req, res);
}

export async function getCorporatePost(req: Request, res: Response): Promise<void> {
  await getPost(PLATFORM_OWNER, req.params.postSlug, res);
}

export async function listCorporateCategories(_req: Request, res: Response): Promise<void> {
  await listCategories(PLATFORM_OWNER, res);
}

export async function listCorporateTags(_req: Request, res: Response): Promise<void> {
  await listTags(PLATFORM_OWNER, res);
}

export async function corporateSitemapEntries(_req: Request, res: Response): Promise<void> {
  await sitemapEntries(PLATFORM_OWNER, res);
}
