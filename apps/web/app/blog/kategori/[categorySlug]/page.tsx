import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getCorporateBlogCategories, getCorporateBlogPosts } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface CorporateBlogCategoryPageProps {
  params: Promise<{ categorySlug: string }>;
  searchParams: Promise<{ page?: string; search?: string }>;
}

export async function generateMetadata({ params }: CorporateBlogCategoryPageProps): Promise<Metadata> {
  const { categorySlug } = await params;
  const categories = await getCorporateBlogCategories();
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category) return { title: "Kategori bulunamadı" };

  return {
    title: `${category.name} — Blog`,
    alternates: { canonical: `${getSiteUrl()}/blog/kategori/${categorySlug}` },
  };
}

export default async function CorporateBlogCategoryPage({ params, searchParams }: CorporateBlogCategoryPageProps) {
  const { categorySlug } = await params;
  const { page, search } = await searchParams;
  const categories = await getCorporateBlogCategories();
  const category = categories.find((c) => c.slug === categorySlug);
  if (!category) notFound();

  const result = await getCorporateBlogPosts({ category: categorySlug, search, page: page ? Number(page) : undefined });

  return (
    <>
      <MarketingHeader />
      <main>
        <PageBanner title={category.name} subtitle={category.description ?? undefined} />
        <BlogListing
          basePath={`/blog/kategori/${categorySlug}`}
          categoryBasePath="/blog/kategori"
          result={result}
          categories={categories}
          currentCategorySlug={categorySlug}
          currentSearch={search}
        />
      </main>
      <MarketingFooter />
    </>
  );
}
