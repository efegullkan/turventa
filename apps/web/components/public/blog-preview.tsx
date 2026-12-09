import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type { WebsiteTheme } from "@turventa/shared";
import { getAgencyBlogPosts } from "@/lib/public-blog";
import { formatDate } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";

/** Latest posts from the agency's own blog — only rendered when it has any. */
export async function BlogPreview({ agencySlug, theme }: { agencySlug: string; theme: WebsiteTheme }) {
  const result = await getAgencyBlogPosts(agencySlug, { pageSize: 3 });
  if (result.items.length === 0) return null;

  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
              Seyahat Rehberi
            </span>
            <h2
              className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
              style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
            >
              Blogdan Son Yazılar
            </h2>
            <p className="mt-3 text-base text-muted sm:text-lg">Gezi önerileri, rota rehberleri ve duyurular.</p>
          </div>
          <Link
            href={`/agency/${agencySlug}/blog`}
            className="inline-flex items-center gap-1.5 text-base font-semibold"
            style={{ color: "var(--agency-primary)" }}
          >
            Tüm yazılar <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {result.items.map((post, index) => (
            <Reveal key={post.id} delay={index * 120} className="h-full">
              <Link
                href={`/agency/${agencySlug}/blog/${post.slug}`}
                className="group flex h-full flex-col overflow-hidden border border-border bg-white shadow-subtle transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lifted-lg"
                style={{ borderRadius: "var(--radius-card)" }}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                  {post.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.coverImageUrl}
                      alt={post.coverImageAlt ?? post.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, var(--agency-secondary), var(--agency-primary))" }} />
                  )}
                  {post.category ? (
                    <span
                      className="absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
                      style={{ backgroundColor: "var(--agency-primary)" }}
                    >
                      {post.category.name}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="line-clamp-2 text-lg font-bold leading-snug text-dark">{post.title}</h3>
                  {post.excerpt ? <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{post.excerpt}</p> : null}
                  <p className="mt-auto flex items-center gap-3 pt-4 text-xs text-muted">
                    {post.publishedAt ? <span>{formatDate(post.publishedAt)}</span> : null}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {post.readMinutes} dk okuma
                    </span>
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
