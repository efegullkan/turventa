import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBanner } from "@/components/public/page-banner";
import { BlogListing } from "@/components/blog/blog-listing";
import { getAgencyBySlug } from "@/lib/public-site";
import { getAgencyBlogCategories, getAgencyBlogPosts, getAgencyBlogTags } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface AgencyBlogTagPageProps {
  params: Promise<{ agencySlug: string; tagSlug: string }>;
  searchParams: Promise<{ page?: string; search?: string }>;
}

export async function generateMetadata({ params }: AgencyBlogTagPageProps): Promise<Metadata> {
  const { agencySlug, tagSlug } = await params;
  const [agency, tags] = await Promise.all([getAgencyBySlug(agencySlug), getAgencyBlogTags(agencySlug)]);
  const tag = tags.find((t) => t.slug === tagSlug);
  if (!agency || !tag) return { title: "Etiket bulunamadı" };

  const title = `#${tag.name} — ${agency.name} Blog`;
  const canonical = `${getSiteUrl()}/agency/${agencySlug}/blog/etiket/${tagSlug}`;
  return { title, alternates: { canonical } };
}

export default async function AgencyBlogTagPage({ params, searchParams }: AgencyBlogTagPageProps) {
  const { agencySlug, tagSlug } = await params;
  const { page, search } = await searchParams;
  const [agency, categories, tags] = await Promise.all([
    getAgencyBySlug(agencySlug),
    getAgencyBlogCategories(agencySlug),
    getAgencyBlogTags(agencySlug),
  ]);
  if (!agency) return null;

  const tag = tags.find((t) => t.slug === tagSlug);
  if (!tag) notFound();

  const result = await getAgencyBlogPosts(agencySlug, { tag: tagSlug, search, page: page ? Number(page) : undefined });

  return (
    <>
      <PageBanner title={`#${tag.name}`} />
      <BlogListing
        basePath={`/agency/${agencySlug}/blog/etiket/${tagSlug}`}
        categoryBasePath={`/agency/${agencySlug}/blog/kategori`}
        result={result}
        categories={categories}
        currentSearch={search}
      />
    </>
  );
}
