import type { BlogCategoryDTO, BlogPostDTO, BlogPostListResultDTO, BlogPostStatus, BlogTagDTO } from "@turventa/shared";
import { apiClient } from "./api-client";

export interface BlogPostInput {
  title: string;
  slug?: string | null;
  excerpt: string | null;
  body: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string | null;
  tagIds: string[];
}

export interface BlogPostListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: BlogPostStatus;
  categoryId?: string;
  tagId?: string;
}

function toQuery(params: BlogPostListParams): string {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.tagId) query.set("tagId", params.tagId);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/** Shape shared by blogApi (agency, /blog/*) and adminBlogApi (platform,
 * /admin/blog/*) — the editor form and list components are written once
 * against this interface and reused by both the dashboard and the admin
 * panel, taking whichever client matches the signed-in user. */
export interface BlogApiClient {
  listPosts: (params: BlogPostListParams, token: string) => Promise<BlogPostListResultDTO>;
  getPost: (id: string, token: string) => Promise<BlogPostDTO>;
  createPost: (input: BlogPostInput, token: string) => Promise<BlogPostDTO>;
  updatePost: (id: string, input: BlogPostInput, token: string) => Promise<BlogPostDTO>;
  deletePost: (id: string, token: string) => Promise<unknown>;
  publishPost: (id: string, token: string) => Promise<BlogPostDTO>;
  schedulePost: (id: string, publishAt: string, token: string) => Promise<BlogPostDTO>;
  unpublishPost: (id: string, token: string) => Promise<BlogPostDTO>;
  archivePost: (id: string, token: string) => Promise<BlogPostDTO>;
  restorePost: (id: string, token: string) => Promise<BlogPostDTO>;
  listCategories: (token: string) => Promise<BlogCategoryDTO[]>;
  createCategory: (input: { name: string; slug?: string | null; description: string | null }, token: string) => Promise<BlogCategoryDTO>;
  updateCategory: (
    id: string,
    input: { name: string; slug?: string | null; description: string | null },
    token: string
  ) => Promise<BlogCategoryDTO>;
  deleteCategory: (id: string, token: string) => Promise<unknown>;
  listTags: (token: string) => Promise<BlogTagDTO[]>;
  createTag: (input: { name: string; slug?: string | null }, token: string) => Promise<BlogTagDTO>;
  updateTag: (id: string, input: { name: string; slug?: string | null }, token: string) => Promise<BlogTagDTO>;
  deleteTag: (id: string, token: string) => Promise<unknown>;
}

/** Thin, typed wrapper over the agency-scoped blog API — mirrors
 * website-studio-api.ts so every dashboard blog page calls through here
 * rather than hitting apiClient.* with raw paths. */
export const blogApi: BlogApiClient = {
  listPosts: (params: BlogPostListParams, token: string) =>
    apiClient.get<BlogPostListResultDTO>(`/blog/posts${toQuery(params)}`, token),
  getPost: (id: string, token: string) => apiClient.get<BlogPostDTO>(`/blog/posts/${id}`, token),
  createPost: (input: BlogPostInput, token: string) => apiClient.post<BlogPostDTO>("/blog/posts", input, token),
  updatePost: (id: string, input: BlogPostInput, token: string) =>
    apiClient.patch<BlogPostDTO>(`/blog/posts/${id}`, input, token),
  deletePost: (id: string, token: string) => apiClient.delete(`/blog/posts/${id}`, token),
  publishPost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/blog/posts/${id}/publish`, {}, token),
  schedulePost: (id: string, publishAt: string, token: string) =>
    apiClient.post<BlogPostDTO>(`/blog/posts/${id}/schedule`, { publishAt }, token),
  unpublishPost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/blog/posts/${id}/unpublish`, {}, token),
  archivePost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/blog/posts/${id}/archive`, {}, token),
  restorePost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/blog/posts/${id}/restore`, {}, token),

  listCategories: (token: string) => apiClient.get<BlogCategoryDTO[]>("/blog/categories", token),
  createCategory: (input: { name: string; slug?: string | null; description: string | null }, token: string) =>
    apiClient.post<BlogCategoryDTO>("/blog/categories", input, token),
  updateCategory: (
    id: string,
    input: { name: string; slug?: string | null; description: string | null },
    token: string
  ) => apiClient.patch<BlogCategoryDTO>(`/blog/categories/${id}`, input, token),
  deleteCategory: (id: string, token: string) => apiClient.delete(`/blog/categories/${id}`, token),

  listTags: (token: string) => apiClient.get<BlogTagDTO[]>("/blog/tags", token),
  createTag: (input: { name: string; slug?: string | null }, token: string) =>
    apiClient.post<BlogTagDTO>("/blog/tags", input, token),
  updateTag: (id: string, input: { name: string; slug?: string | null }, token: string) =>
    apiClient.patch<BlogTagDTO>(`/blog/tags/${id}`, input, token),
  deleteTag: (id: string, token: string) => apiClient.delete(`/blog/tags/${id}`, token),
};
