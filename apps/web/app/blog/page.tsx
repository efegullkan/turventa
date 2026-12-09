import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getCorporateBlogCategories, getCorporateBlogPosts } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface CorporateBlogPageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export const metadata: Metadata = {
  title: "Blog",
  description: "Turventa ekibinden seyahat acenteleri için dijitalleşme, satış ve işletme yönetimi üzerine yazılar.",
  alternates: { canonical: `${getSiteUrl()}/blog` },
};

export default async function CorporateBlogPage({ searchParams }: CorporateBlogPageProps) {
  const { search, page } = await searchParams;
  const [result, categories] = await Promise.all([
    getCorporateBlogPosts({ search, page: page ? Number(page) : undefined }),
    getCorporateBlogCategories(),
  ]);

  return (
    <>
      <MarketingHeader />
      <main>
        <PageBanner
          title="Turventa Blog"
          subtitle="Seyahat acenteleri için dijitalleşme, satış ve işletme yönetimi üzerine yazılar."
        />
        <BlogListing basePath="/blog" categoryBasePath="/blog/kategori" result={result} categories={categories} currentSearch={search} />
      </main>
      <MarketingFooter />
    </>
  );
}
