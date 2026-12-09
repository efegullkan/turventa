import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getCorporateBlogCategories, getCorporateBlogPosts, getCorporateBlogTags } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface CorporateBlogTagPageProps {
  params: Promise<{ tagSlug: string }>;
  searchParams: Promise<{ page?: string; search?: string }>;
}

export async function generateMetadata({ params }: CorporateBlogTagPageProps): Promise<Metadata> {
  const { tagSlug } = await params;
  const tags = await getCorporateBlogTags();
  const tag = tags.find((t) => t.slug === tagSlug);
  if (!tag) return { title: "Etiket bulunamadı" };

  return {
    title: `#${tag.name} — Blog`,
    alternates: { canonical: `${getSiteUrl()}/blog/etiket/${tagSlug}` },
  };
}

export default async function CorporateBlogTagPage({ params, searchParams }: CorporateBlogTagPageProps) {
  const { tagSlug } = await params;
  const { page, search } = await searchParams;
  const [categories, tags] = await Promise.all([getCorporateBlogCategories(), getCorporateBlogTags()]);
  const tag = tags.find((t) => t.slug === tagSlug);
  if (!tag) notFound();

  const result = await getCorporateBlogPosts({ tag: tagSlug, search, page: page ? Number(page) : undefined });

  return (
    <>
      <MarketingHeader />
      <main>
        <PageBanner title={`#${tag.name}`} />
        <BlogListing
          basePath={`/blog/etiket/${tagSlug}`}
          categoryBasePath="/blog/kategori"
          result={result}
          categories={categories}
          currentSearch={search}
        />
      </main>
      <MarketingFooter />
    </>
  );
}
