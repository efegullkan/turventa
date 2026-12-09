import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import type { BlogPostDTO, BlogPostSummaryDTO } from "@turventa/shared";
import { formatDate } from "@/lib/utils";
import { MarkdownContent } from "./markdown-content";
import { BlogCard } from "./blog-card";
import { BlogShareButtons } from "./blog-share-buttons";

interface BlogPostDetailProps {
  post: BlogPostDTO;
  related: BlogPostSummaryDTO[];
  basePath: string;
  categoryBasePath: string;
  tagBasePath: string;
  shareUrl: string;
  publisherName: string;
  cta?: React.ReactNode;
}

export function BlogPostDetail({ post, related, basePath, categoryBasePath, tagBasePath, shareUrl, publisherName, cta }: BlogPostDetailProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt ?? post.seoDescription ?? undefined,
    image: post.coverImageUrl ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    author: { "@type": "Organization", name: publisherName },
    publisher: { "@type": "Organization", name: publisherName },
    mainEntityOfPage: shareUrl,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {post.coverImageUrl ? (
        <div className="relative h-72 w-full overflow-hidden sm:h-[420px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.coverImageUrl} alt={post.coverImageAlt ?? post.title} className="h-full w-full object-cover" />
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "linear-gradient(to top, rgba(16,24,40,0.55) 0%, rgba(16,24,40,0) 40%)" }}
          />
        </div>
      ) : null}

      <div className="container max-w-2xl py-10 sm:py-14">
        <Link href={basePath} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark">
          <ArrowLeft className="h-4 w-4" />
          Tüm yazılar
        </Link>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-muted">
          {post.category ? (
            <Link
              href={`${categoryBasePath}/${post.category.slug}`}
              className="rounded-full px-2.5 py-1 font-medium text-white"
              style={{ backgroundColor: "var(--agency-primary, #4f6bff)" }}
            >
              {post.category.name}
            </Link>
          ) : null}
          <span>{post.publishedAt ? formatDate(post.publishedAt) : ""}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readMinutes} dk okuma
          </span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-dark sm:text-4xl">
          {post.title}
        </h1>
        {post.excerpt ? <p className="mt-4 text-lg leading-relaxed text-muted">{post.excerpt}</p> : null}

        <div className="mt-8">
          <MarkdownContent content={post.body} />
        </div>

        {post.tags.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-6">
            {post.tags.map((tag) => (
              <Link
                key={tag.id}
                href={`${tagBasePath}/${tag.slug}`}
                className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted hover:border-brand/40 hover:text-dark"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        ) : null}

        <div className="mt-6 border-t border-border pt-6">
          <BlogShareButtons url={shareUrl} title={post.title} />
        </div>

        {cta}
      </div>

      {related.length > 0 ? (
        <div className="border-t border-border bg-surface py-12 sm:py-16">
          <div className="container">
            <h2 className="font-display text-xl font-semibold text-dark sm:text-2xl">İlgili Yazılar</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {related.map((item) => (
                <BlogCard key={item.id} post={item} href={`${basePath}/${item.slug}`} />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
