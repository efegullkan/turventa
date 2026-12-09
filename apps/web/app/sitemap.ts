import type { MetadataRoute } from "next";
import { getCorporateBlogSitemapEntries } from "@/lib/public-blog";
import { getSiteUrl } from "@/lib/site-url";

/**
 * TURVENTA's own corporate site sitemap — the marketing pages and the
 * corporate blog. Deliberately does NOT attempt to enumerate every
 * agency's storefront/blog URLs here: agencies are served under
 * /agency/[slug]/* on this one shared domain (no custom domain support
 * exists yet), so a single combined sitemap would need to fetch and
 * paginate through every agency's content on every crawl — expensive, and
 * presenting it as settled architecture would misrepresent a feature
 * (per-agency domains) that doesn't exist yet. Once custom domains land,
 * each agency's own origin should get its own sitemap instead.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/features`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/pricing`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/destek`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/fotograf-kaynaklari`, changeFrequency: "yearly", priority: 0.2 },
    ...["kullanim-sartlari", "gizlilik", "kvkk", "cerez-politikasi", "veri-isleme-sozlesmesi"].map((slug) => ({
      url: `${siteUrl}/${slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    { url: `${siteUrl}/blog`, changeFrequency: "daily", priority: 0.8 },
  ];

  const posts = await getCorporateBlogSitemapEntries();
  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticPages, ...postPages];
}
