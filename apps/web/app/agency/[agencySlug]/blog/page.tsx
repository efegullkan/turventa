import type { Metadata } from "next";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getAgencyBySlug, notFoundMetadata } from "@/lib/public-site";
import { getAgencyBlogCategories, getAgencyBlogPosts } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface AgencyBlogPageProps {
  params: Promise<{ agencySlug: string }>;
  searchParams: Promise<{ search?: string; page?: string }>;
}

export async function generateMetadata({ params }: AgencyBlogPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);

  const title = `Blog — ${agency.name}`;
  const description = `${agency.name} ekibinden seyahat rehberleri, gezi önerileri ve duyurular.`;
  const canonical = `${getSiteUrl()}/agency/${agencySlug}/blog`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, images: agency.logoUrl ? [agency.logoUrl] : undefined },
  };
}

export default async function AgencyBlogPage({ params, searchParams }: AgencyBlogPageProps) {
  const { agencySlug } = await params;
  const { search, page } = await searchParams;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [result, categories] = await Promise.all([
    getAgencyBlogPosts(agencySlug, { search, page: page ? Number(page) : undefined }),
    getAgencyBlogCategories(agencySlug),
  ]);

  return (
    <>
      <PageBanner
        title="Blog"
        subtitle={`${agency.name} ekibinden seyahat rehberleri ve duyurular.`}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Blog" }]}
      />
      <BlogListing
        basePath={`/agency/${agencySlug}/blog`}
        categoryBasePath={`/agency/${agencySlug}/blog/kategori`}
        result={result}
        categories={categories}
        currentSearch={search}
      />
    </>
  );
}
