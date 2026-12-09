import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getAgencyBySlug } from "@/lib/public-site";
import { getAgencyBlogPost } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";
import { BlogPostDetail } from "@/components/blog/blog-post-detail";

interface AgencyBlogPostPageProps {
  params: Promise<{ agencySlug: string; postSlug: string }>;
}

export async function generateMetadata({ params }: AgencyBlogPostPageProps): Promise<Metadata> {
  const { agencySlug, postSlug } = await params;
  const [agency, lookup] = await Promise.all([getAgencyBySlug(agencySlug), getAgencyBlogPost(agencySlug, postSlug)]);
  if (!agency || lookup.kind !== "found") return { title: "Yazı bulunamadı" };

  const { post } = lookup;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || `${agency.name} blogundan bir yazı.`;
  const canonical = `${getSiteUrl()}/agency/${agencySlug}/blog/${post.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      images: post.coverImageUrl ? [post.coverImageUrl] : agency.logoUrl ? [agency.logoUrl] : undefined,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
    },
  };
}

export default async function AgencyBlogPostPage({ params }: AgencyBlogPostPageProps) {
  const { agencySlug, postSlug } = await params;
  const [agency, lookup] = await Promise.all([getAgencyBySlug(agencySlug), getAgencyBlogPost(agencySlug, postSlug)]);
  if (!agency) notFound();

  if (lookup.kind === "redirect") {
    permanentRedirect(`/agency/${agencySlug}/blog/${lookup.slug}`);
  }
  if (lookup.kind === "not_found") notFound();

  const { post, related } = lookup;

  return (
    <BlogPostDetail
      post={post}
      related={related}
      basePath={`/agency/${agencySlug}/blog`}
      categoryBasePath={`/agency/${agencySlug}/blog/kategori`}
      tagBasePath={`/agency/${agencySlug}/blog/etiket`}
      shareUrl={`${getSiteUrl()}/agency/${agencySlug}/blog/${post.slug}`}
      publisherName={agency.name}
      cta={
        <div
          className="mt-10 flex flex-col items-start gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between"
          style={{ background: "linear-gradient(135deg, var(--agency-secondary, #172554), var(--agency-primary, #4f6bff))" }}
        >
          <div>
            <p className="text-sm font-medium text-white/80">Hayalinizdeki yolculuğa hazır mısınız?</p>
            <p className="mt-1 text-lg font-semibold text-white">{agency.name} turlarını keşfedin.</p>
          </div>
          <Link
            href={`/agency/${agencySlug}/turlar`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-dark hover:bg-white/90"
          >
            Turları Gör
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      }
    />
  );
}
