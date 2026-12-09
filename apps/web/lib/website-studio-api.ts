import type {
  AssetDTO,
  WebsiteDesignDirection,
  WebsiteNavItemDTO,
  WebsitePageMetaDTO,
  WebsitePageType,
  WebsiteSectionConfig,
  WebsiteSectionDTO,
  WebsiteSectionType,
  WebsiteStudioOverviewDTO,
  WebsiteTheme,
} from "@turventa/shared";
import { apiClient } from "./api-client";

/** Thin, typed wrappers over the Website Studio API — every dashboard page
 * under app/dashboard/website/** calls through these rather than hitting
 * apiClient.* with raw paths, so the endpoint list only lives in one place. */
export const websiteStudioApi = {
  getOverview: (token: string) => apiClient.get<WebsiteStudioOverviewDTO>("/website/overview", token),
  updateTheme: (theme: WebsiteTheme, token: string) => apiClient.patch<WebsiteTheme>("/website/theme", theme, token),
  setDesignDirection: (designDirection: WebsiteDesignDirection, token: string) =>
    apiClient.post<WebsiteTheme>("/website/theme/design-direction", { designDirection }, token),
  publish: (token: string) => apiClient.post<{ status: string; publishedAt: string }>("/website/publish", {}, token),

  listSections: (token: string) => apiClient.get<WebsiteSectionDTO[]>("/website/sections", token),
  addSection: (type: WebsiteSectionType, token: string) =>
    apiClient.post<WebsiteSectionDTO>("/website/sections", { type }, token),
  updateSection: (id: string, config: WebsiteSectionConfig, token: string) =>
    apiClient.patch<WebsiteSectionDTO>(`/website/sections/${id}`, { config }, token),
  setSectionVisibility: (id: string, isVisible: boolean, token: string) =>
    apiClient.patch<WebsiteSectionDTO>(`/website/sections/${id}/visibility`, { isVisible }, token),
  deleteSection: (id: string, token: string) => apiClient.delete(`/website/sections/${id}`, token),
  duplicateSection: (id: string, token: string) =>
    apiClient.post<WebsiteSectionDTO>(`/website/sections/${id}/duplicate`, {}, token),
  reorderSections: (orderedIds: string[], token: string) =>
    apiClient.post<WebsiteSectionDTO[]>("/website/sections/reorder", { orderedIds }, token),

  listNavItems: (token: string) => apiClient.get<WebsiteNavItemDTO[]>("/website/nav-items", token),
  addNavItem: (
    input: { label: string; kind: "page" | "external"; target: string },
    token: string
  ) => apiClient.post<WebsiteNavItemDTO>("/website/nav-items", input, token),
  updateNavItem: (
    id: string,
    input: { label: string; target?: string },
    token: string
  ) => apiClient.patch<WebsiteNavItemDTO>(`/website/nav-items/${id}`, input, token),
  setNavItemVisibility: (id: string, isVisible: boolean, token: string) =>
    apiClient.patch<WebsiteNavItemDTO>(`/website/nav-items/${id}/visibility`, { isVisible }, token),
  deleteNavItem: (id: string, token: string) => apiClient.delete(`/website/nav-items/${id}`, token),
  reorderNavItems: (orderedIds: string[], token: string) =>
    apiClient.post<WebsiteNavItemDTO[]>("/website/nav-items/reorder", { orderedIds }, token),

  listPageMeta: (token: string) => apiClient.get<WebsitePageMetaDTO[]>("/website/pages", token),
  updatePageMeta: (
    pageType: WebsitePageType,
    input: { seoTitle: string | null; seoDescription: string | null },
    token: string
  ) => apiClient.patch<WebsitePageMetaDTO>(`/website/pages/${pageType}`, input, token),

  listAssets: (token: string) => apiClient.get<AssetDTO[]>("/website/assets", token),
  updateAsset: (id: string, altText: string | null, token: string) =>
    apiClient.patch<AssetDTO>(`/website/assets/${id}`, { altText }, token),
  deleteAsset: (id: string, token: string) => apiClient.delete(`/website/assets/${id}`, token),
};
