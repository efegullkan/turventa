import Link from "next/link";
import { Search } from "lucide-react";
import type { BlogCategoryDTO } from "@turventa/shared";
import type { PublicBlogListResult } from "@/lib/public-blog";
import { BlogCard } from "./blog-card";
import { EmptyState } from "@/components/ui/empty-state";

interface BlogListingProps {
  basePath: string;
  categoryBasePath: string;
  result: PublicBlogListResult;
  categories: BlogCategoryDTO[];
  currentCategorySlug?: string;
  currentSearch?: string;
}

/** The post grid + search + category filter + pagination body, shared by
 * every blog index (agency, corporate, and category-filtered variants of
 * both). Entirely link/form based — no client JS needed for search or
 * pagination, so it works and is crawlable even with JS disabled. */
export function BlogListing({ basePath, categoryBasePath, result, categories, currentCategorySlug, currentSearch }: BlogListingProps) {
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const isFirstPageUnfiltered = result.page === 1 && !currentSearch;

  function pageHref(page: number): string {
    const query = new URLSearchParams();
    if (currentSearch) query.set("search", currentSearch);
    if (page > 1) query.set("page", String(page));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <div className="container py-10 sm:py-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <form action={basePath} method="get" className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="search"
            defaultValue={currentSearch}
            placeholder="Yazılarda ara..."
            className="w-full rounded-full border border-border bg-white py-2.5 pl-10 pr-4 text-sm text-dark placeholder:text-muted/60 focus:outline-none focus:ring-2"
            style={{ "--tw-ring-color": "var(--agency-primary, #4f6bff)" } as React.CSSProperties}
          />
        </form>

        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={basePath}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                !currentCategorySlug ? "border-transparent text-white" : "border-border text-muted hover:text-dark"
              }`}
              style={!currentCategorySlug ? { backgroundColor: "var(--agency-primary, #4f6bff)" } : undefined}
            >
              Tümü
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`${categoryBasePath}/${category.slug}`}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  currentCategorySlug === category.slug ? "border-transparent text-white" : "border-border text-muted hover:text-dark"
                }`}
                style={currentCategorySlug === category.slug ? { backgroundColor: "var(--agency-primary, #4f6bff)" } : undefined}
              >
                {category.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {result.items.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="Henüz yazı yok" description="Bu kriterlere uygun bir yazı bulunamadı." />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((post, index) => (
            <BlogCard
              key={post.id}
              post={post}
              href={`${basePath}/${post.slug}`}
              featured={isFirstPageUnfiltered && !currentCategorySlug && index === 0}
            />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-10 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <Link
              key={page}
              href={pageHref(page)}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium ${
                page === result.page ? "text-white" : "text-muted hover:text-dark"
              }`}
              style={page === result.page ? { backgroundColor: "var(--agency-primary, #4f6bff)" } : undefined}
            >
              {page}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
