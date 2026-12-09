import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { BlogPostDetail } from "@/components/blog/blog-post-detail";
import { getCorporateBlogPost } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

interface CorporateBlogPostPageProps {
  params: Promise<{ postSlug: string }>;
}

export async function generateMetadata({ params }: CorporateBlogPostPageProps): Promise<Metadata> {
  const { postSlug } = await params;
  const lookup = await getCorporateBlogPost(postSlug);
  if (lookup.kind !== "found") return { title: "Yazı bulunamadı" };

  const { post } = lookup;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || "Turventa blogundan bir yazı.";
  const canonical = `${getSiteUrl()}/blog/${post.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
    },
  };
}

export default async function CorporateBlogPostPage({ params }: CorporateBlogPostPageProps) {
  const { postSlug } = await params;
  const lookup = await getCorporateBlogPost(postSlug);

  if (lookup.kind === "redirect") {
    permanentRedirect(`/blog/${lookup.slug}`);
  }
  if (lookup.kind === "not_found") notFound();

  const { post, related } = lookup;

  return (
    <>
      <MarketingHeader />
      <main>
        <BlogPostDetail
          post={post}
          related={related}
          basePath="/blog"
          categoryBasePath="/blog/kategori"
          tagBasePath="/blog/etiket"
          shareUrl={`${getSiteUrl()}/blog/${post.slug}`}
          publisherName="Turventa"
          cta={
            <div className="mt-10 flex flex-col items-start gap-4 rounded-2xl bg-dark p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-white/70">Acentenizi dijitalleştirmeye hazır mısınız?</p>
                <p className="mt-1 text-lg font-semibold text-white">Turventa ile ücretsiz başlayın.</p>
              </div>
              <Link
                href="/register"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-dark hover:bg-white/90"
              >
                Ücretsiz Başla
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          }
        />
      </main>
      <MarketingFooter />
    </>
  );
}
