import type { BlogCategoryDTO, BlogPostDTO, BlogPostListResultDTO, BlogPostStatus, BlogTagDTO } from "@turventa/shared";
import { apiClient } from "./api-client";
import type { BlogApiClient, BlogPostInput, BlogPostListParams } from "./blog-api";

function toQuery(params: BlogPostListParams): string {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status as BlogPostStatus);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.tagId) query.set("tagId", params.tagId);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/** Same shape as blogApi, but every call hits /admin/blog/* — TURVENTA's
 * own corporate blog, authorized by the super-admin token only. */
export const adminBlogApi: BlogApiClient = {
  listPosts: (params: BlogPostListParams, token: string) =>
    apiClient.get<BlogPostListResultDTO>(`/admin/blog/posts${toQuery(params)}`, token),
  getPost: (id: string, token: string) => apiClient.get<BlogPostDTO>(`/admin/blog/posts/${id}`, token),
  createPost: (input: BlogPostInput, token: string) => apiClient.post<BlogPostDTO>("/admin/blog/posts", input, token),
  updatePost: (id: string, input: BlogPostInput, token: string) =>
    apiClient.patch<BlogPostDTO>(`/admin/blog/posts/${id}`, input, token),
  deletePost: (id: string, token: string) => apiClient.delete(`/admin/blog/posts/${id}`, token),
  publishPost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/admin/blog/posts/${id}/publish`, {}, token),
  schedulePost: (id: string, publishAt: string, token: string) =>
    apiClient.post<BlogPostDTO>(`/admin/blog/posts/${id}/schedule`, { publishAt }, token),
  unpublishPost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/admin/blog/posts/${id}/unpublish`, {}, token),
  archivePost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/admin/blog/posts/${id}/archive`, {}, token),
  restorePost: (id: string, token: string) => apiClient.post<BlogPostDTO>(`/admin/blog/posts/${id}/restore`, {}, token),

  listCategories: (token: string) => apiClient.get<BlogCategoryDTO[]>("/admin/blog/categories", token),
  createCategory: (input: { name: string; slug?: string | null; description: string | null }, token: string) =>
    apiClient.post<BlogCategoryDTO>("/admin/blog/categories", input, token),
  updateCategory: (
    id: string,
    input: { name: string; slug?: string | null; description: string | null },
    token: string
  ) => apiClient.patch<BlogCategoryDTO>(`/admin/blog/categories/${id}`, input, token),
  deleteCategory: (id: string, token: string) => apiClient.delete(`/admin/blog/categories/${id}`, token),

  listTags: (token: string) => apiClient.get<BlogTagDTO[]>("/admin/blog/tags", token),
  createTag: (input: { name: string; slug?: string | null }, token: string) =>
    apiClient.post<BlogTagDTO>("/admin/blog/tags", input, token),
  updateTag: (id: string, input: { name: string; slug?: string | null }, token: string) =>
    apiClient.patch<BlogTagDTO>(`/admin/blog/tags/${id}`, input, token),
  deleteTag: (id: string, token: string) => apiClient.delete(`/admin/blog/tags/${id}`, token),
};
