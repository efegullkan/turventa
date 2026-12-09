import Link from "next/link";
import { Clock } from "lucide-react";
import type { BlogPostSummaryDTO } from "@turventa/shared";
import { formatDate } from "@/lib/utils";

interface BlogCardProps {
  post: BlogPostSummaryDTO;
  href: string;
  featured?: boolean;
}

/** Shared between the agency blog and TURVENTA's own corporate blog —
 * color accents use `var(--agency-primary, #4F6BFF)` so it automatically
 * picks up an agency's brand color inside PublicSiteLayout, and falls back
 * to TURVENTA's own brand blue on the corporate pages, which never set
 * that variable. */
export function BlogCard({ post, href, featured = false }: BlogCardProps) {
  return (
    <Link
      href={href}
      className={`group block overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-lifted ${
        featured ? "sm:col-span-2" : ""
      }`}
    >
      <div className={`relative overflow-hidden ${featured ? "aspect-[16/8]" : "aspect-[16/10]"}`}>
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt ?? post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{ background: "linear-gradient(135deg, var(--agency-secondary, #172554), var(--agency-primary, #4f6bff))" }}
          />
        )}
        {post.category ? (
          <span
            className="absolute left-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-sm"
            style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary, #4f6bff) 85%, black 10%)" }}
          >
            {post.category.name}
          </span>
        ) : null}
      </div>
      <div className="p-5">
        <h3 className={`font-display font-semibold leading-tight text-dark ${featured ? "text-xl" : "text-base"}`}>
          {post.title}
        </h3>
        {post.excerpt ? <p className="mt-2 line-clamp-2 text-sm text-muted">{post.excerpt}</p> : null}
        <div className="mt-4 flex items-center gap-3 text-xs text-muted">
          <span>{post.publishedAt ? formatDate(post.publishedAt) : ""}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readMinutes} dk okuma
          </span>
        </div>
      </div>
    </Link>
  );
}
