import { cache } from "react";
import type { ApiResponse, BlogCategoryDTO, BlogPostDTO, BlogPostSummaryDTO, BlogTagDTO } from "@turventa/shared";

/** Server-side data access for public blog pages — both an agency's own
 * blog (/agency/[agencySlug]/blog/*) and TURVENTA's corporate blog
 * (/blog/*). Mirrors lib/public-site.ts's fetch-and-cache pattern. */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

async function fetchJson<T>(path: string): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  const payload = (await response.json()) as ApiResponse<T>;
  return payload.success ? payload.data : null;
}

import { isDemoSlug } from "./demo/constants";
import { getDemoBlogCategories, getDemoBlogList, getDemoBlogPost, getDemoBlogTags } from "./demo/data";

export interface PublicBlogListResult {
  items: BlogPostSummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PublicBlogListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  tag?: string;
}

function toQuery(params: PublicBlogListParams): string {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);
  if (params.tag) query.set("tag", params.tag);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export type PublicPostLookup =
  | { kind: "found"; post: BlogPostDTO; related: BlogPostSummaryDTO[] }
  | { kind: "redirect"; slug: string }
  | { kind: "not_found" };

async function lookupPost(basePath: string, postSlug: string): Promise<PublicPostLookup> {
  const data = await fetchJson<{ post?: BlogPostDTO; related?: BlogPostSummaryDTO[]; redirect?: string }>(
    `${basePath}/posts/${encodeURIComponent(postSlug)}`
  );
  if (!data) return { kind: "not_found" };
  if (data.redirect) return { kind: "redirect", slug: data.redirect };
  if (data.post) return { kind: "found", post: data.post, related: data.related ?? [] };
  return { kind: "not_found" };
}

// --- Agency blog ------------------------------------------------------

export const getAgencyBlogPosts = cache(
  async (agencySlug: string, params: PublicBlogListParams = {}): Promise<PublicBlogListResult> => {
    if (isDemoSlug(agencySlug)) return getDemoBlogList(agencySlug, params);
    const result = await fetchJson<PublicBlogListResult>(`/public/agencies/${agencySlug}/blog/posts${toQuery(params)}`);
    return result ?? { items: [], total: 0, page: 1, pageSize: 10 };
  }
);

export const getAgencyBlogPost = cache(async (agencySlug: string, postSlug: string): Promise<PublicPostLookup> => {
  if (isDemoSlug(agencySlug)) {
    const found = await getDemoBlogPost(agencySlug, postSlug);
    return found ? { kind: "found", post: found.post, related: found.related } : { kind: "not_found" };
  }
  return lookupPost(`/public/agencies/${agencySlug}/blog`, postSlug);
});

export const getAgencyBlogCategories = cache(async (agencySlug: string): Promise<BlogCategoryDTO[]> => {
  if (isDemoSlug(agencySlug)) return getDemoBlogCategories(agencySlug);
  const result = await fetchJson<BlogCategoryDTO[]>(`/public/agencies/${agencySlug}/blog/categories`);
  return result ?? [];
});

export const getAgencyBlogTags = cache(async (agencySlug: string): Promise<BlogTagDTO[]> => {
  if (isDemoSlug(agencySlug)) return getDemoBlogTags(agencySlug);
  const result = await fetchJson<BlogTagDTO[]>(`/public/agencies/${agencySlug}/blog/tags`);
  return result ?? [];
});

// --- TURVENTA corporate blog --------------------------------------------

export const getCorporateBlogPosts = cache(async (params: PublicBlogListParams = {}): Promise<PublicBlogListResult> => {
  const result = await fetchJson<PublicBlogListResult>(`/public/blog/posts${toQuery(params)}`);
  return result ?? { items: [], total: 0, page: 1, pageSize: 10 };
});

export const getCorporateBlogPost = cache(async (postSlug: string): Promise<PublicPostLookup> =>
  lookupPost("/public/blog", postSlug)
);

export const getCorporateBlogCategories = cache(async (): Promise<BlogCategoryDTO[]> => {
  const result = await fetchJson<BlogCategoryDTO[]>("/public/blog/categories");
  return result ?? [];
});

export const getCorporateBlogTags = cache(async (): Promise<BlogTagDTO[]> => {
  const result = await fetchJson<BlogTagDTO[]>("/public/blog/tags");
  return result ?? [];
});

export const getCorporateBlogSitemapEntries = cache(async (): Promise<Array<{ slug: string; updatedAt: string }>> => {
  const result = await fetchJson<Array<{ slug: string; updatedAt: string }>>("/public/blog/sitemap-entries");
  return result ?? [];
});
