import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getAgencyBySlug } from "@/lib/public-site";
import { getAgencyBlogCategories, getAgencyBlogPosts } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface AgencyBlogCategoryPageProps {
  params: Promise<{ agencySlug: string; categorySlug: string }>;
  searchParams: Promise<{ page?: string; search?: string }>;
}

export async function generateMetadata({ params }: AgencyBlogCategoryPageProps): Promise<Metadata> {
  const { agencySlug, categorySlug } = await params;
  const [agency, categories] = await Promise.all([getAgencyBySlug(agencySlug), getAgencyBlogCategories(agencySlug)]);
  const category = categories.find((c) => c.slug === categorySlug);
  if (!agency || !category) return { title: "Kategori bulunamadı" };

  const title = `${category.name} — ${agency.name} Blog`;
  const canonical = `${getSiteUrl()}/agency/${agencySlug}/blog/kategori/${categorySlug}`;
  return { title, alternates: { canonical } };
}

export default async function AgencyBlogCategoryPage({ params, searchParams }: AgencyBlogCategoryPageProps) {
  const { agencySlug, categorySlug } = await params;
  const { page, search } = await searchParams;
  const [agency, categories] = await Promise.all([getAgencyBySlug(agencySlug), getAgencyBlogCategories(agencySlug)]);
  if (!agency) return null;

  const category = categories.find((c) => c.slug === categorySlug);
  if (!category) notFound();

  const result = await getAgencyBlogPosts(agencySlug, {
    category: categorySlug,
    search,
    page: page ? Number(page) : undefined,
  });

  return (
    <>
      <PageBanner title={category.name} subtitle={category.description ?? undefined} />
      <BlogListing
        basePath={`/agency/${agencySlug}/blog/kategori/${categorySlug}`}
        categoryBasePath={`/agency/${agencySlug}/blog/kategori`}
        result={result}
        categories={categories}
        currentCategorySlug={categorySlug}
        currentSearch={search}
      />
    </>
  );
}
