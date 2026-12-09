import { cache } from "react";
import { cookies } from "next/headers";
import type { BlogCategoryDTO, BlogPostSummaryDTO, BlogTagDTO, ApiResponse } from "@turventa/shared";
import { getDemoCategoryInfo } from "@turventa/shared";
import { applyDemoCustomization, brandPalette, parseDemoCustomization, type DemoPalette } from "./customization";
import { DEMO_SLUG, demoCustomizationCookie, isDemoSlug } from "./constants";
import {
  BUILTIN_CONFIG,
  buildAgency,
  buildBaseTheme,
  buildBlogCategories,
  buildBlogTags,
  buildBookingLookup,
  buildCampaigns,
  buildCredits,
  buildDepartures,
  buildNavItems,
  buildPages,
  buildPosts,
  buildSections,
  buildTourDiscounts,
  buildTours,
  type DemoSiteConfig,
  type ImageCredit,
} from "./engine";
import { getCatalog } from "./catalogs";

/** Server-only data layer for demo storefronts: the built-in showcase and the
 * prospect demos prepared in the admin panel. lib/public-site.ts and
 * lib/public-blog.ts hand control here when the slug is a demo slug, so every
 * storefront page and component renders it exactly like a real agency — but
 * nothing is stored, and bookings never leave the browser. */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/** The demo's branding: built in for the showcase, from the API for a prospect demo
 * (null when it was deleted or never existed). */
export const loadDemoConfig = cache(async (slug: string): Promise<DemoSiteConfig | null> => {
  if (slug === DEMO_SLUG) return BUILTIN_CONFIG;
  if (!isDemoSlug(slug)) return null;
  try {
    const response = await fetch(`${API_URL}/public/demos/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!response.ok) return null;
    const payload = (await response.json()) as ApiResponse<DemoSiteConfig>;
    return payload.success ? payload.data : null;
  } catch {
    return null;
  }
});

function brandPaletteOf(config: DemoSiteConfig): DemoPalette | null {
  if (config.slug === DEMO_SLUG) return null;
  return brandPalette({ primary: config.primaryColor, secondary: config.secondaryColor, accent: config.accentColor });
}

export async function getDemoAgency(slug: string) {
  const config = await loadDemoConfig(slug);
  return config ? buildAgency(config) : null;
}

export async function getDemoWebsiteConfig(slug: string) {
  const config = await loadDemoConfig(slug);
  if (!config) return null;
  const brand = brandPaletteOf(config);
  const store = await cookies();
  const customization = parseDemoCustomization(store.get(demoCustomizationCookie(slug))?.value, brand !== null);
  return {
    theme: applyDemoCustomization(buildBaseTheme(config), customization, brand),
    sections: buildSections(config),
    navItems: buildNavItems(),
    pages: buildPages(config),
  };
}

/** What the floating "customize this site" panel needs besides the theme. */
export interface DemoPanelInfo {
  slug: string;
  agencyName: string;
  brand: DemoPalette | null;
  firstTourSlug: string | null;
  categoryName: string | null;
  credits: ImageCredit[];
}

export async function getDemoPanelInfo(slug: string): Promise<DemoPanelInfo | null> {
  const config = await loadDemoConfig(slug);
  if (!config) return null;
  const catalog = getCatalog(config.categoryId);
  return {
    slug,
    agencyName: config.name,
    brand: brandPaletteOf(config),
    firstTourSlug: catalog.tours[0]?.slug ?? null,
    categoryName: slug === DEMO_SLUG ? null : getDemoCategoryInfo(config.categoryId)?.name ?? null,
    credits: buildCredits(config),
  };
}

async function catalogOf(slug: string) {
  const config = await loadDemoConfig(slug);
  return config ? getCatalog(config.categoryId) : null;
}

export async function getDemoTours(slug: string) {
  const catalog = await catalogOf(slug);
  return catalog ? buildTours(catalog) : [];
}

export async function getDemoTourBySlug(slug: string, tourSlug: string) {
  return (await getDemoTours(slug)).find((tour) => tour.slug === tourSlug) ?? null;
}

export async function getDemoDepartures(slug: string, tourSlug: string) {
  const catalog = await catalogOf(slug);
  return catalog ? buildDepartures(catalog, tourSlug) : [];
}

export async function getDemoCampaigns(slug: string) {
  const catalog = await catalogOf(slug);
  return catalog ? buildCampaigns(catalog) : [];
}

export async function getDemoBannerCampaigns(slug: string) {
  return getDemoCampaigns(slug);
}

export async function getDemoTourDiscounts(slug: string, tourIds: string[]) {
  const catalog = await catalogOf(slug);
  return catalog ? buildTourDiscounts(catalog, tourIds) : {};
}

export async function getDemoBookingLookup(slug: string, reference: string) {
  const catalog = await catalogOf(slug);
  return catalog ? buildBookingLookup(catalog, reference) : null;
}

/* ── blog ──────────────────────────────────────────────────────────── */

function toSummary(post: ReturnType<typeof buildPosts>[number]): BlogPostSummaryDTO {
  return {
    id: post.id,
    scope: post.scope,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    status: post.status,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    readMinutes: post.readMinutes,
    category: post.category,
    tags: post.tags,
  };
}

export async function getDemoBlogList(slug: string, params: { page?: number; pageSize?: number; search?: string; category?: string; tag?: string }) {
  const catalog = await catalogOf(slug);
  const pageSize = params.pageSize ?? 10;
  const page = Math.max(1, params.page ?? 1);
  const search = params.search?.trim().toLocaleLowerCase("tr");

  const filtered = (catalog ? buildPosts(catalog) : []).filter((post) => {
    if (params.category && post.category?.slug !== params.category) return false;
    if (params.tag && !post.tags.some((tag) => tag.slug === params.tag)) return false;
    if (search && !(post.title + " " + (post.excerpt ?? "")).toLocaleLowerCase("tr").includes(search)) return false;
    return true;
  });

  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize).map(toSummary),
    total: filtered.length,
    page,
    pageSize,
  };
}

export async function getDemoBlogPost(slug: string, postSlug: string) {
  const catalog = await catalogOf(slug);
  const posts = catalog ? buildPosts(catalog) : [];
  const post = posts.find((item) => item.slug === postSlug);
  if (!post) return null;
  // Same category first, then the rest — so "related" actually relates.
  const related = [...posts.filter((item) => item.id !== post.id && item.category?.slug === post.category?.slug), ...posts.filter((item) => item.id !== post.id && item.category?.slug !== post.category?.slug)]
    .slice(0, 3)
    .map(toSummary);
  return { post, related };
}

export async function getDemoBlogCategories(slug: string): Promise<BlogCategoryDTO[]> {
  const catalog = await catalogOf(slug);
  return catalog ? buildBlogCategories(catalog) : [];
}

export async function getDemoBlogTags(slug: string): Promise<BlogTagDTO[]> {
  const catalog = await catalogOf(slug);
  return catalog ? buildBlogTags(catalog) : [];
}
