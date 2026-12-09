import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicSiteLayout } from "@/components/public/public-site-layout";
import { getAgencyBySlug, getAgencyTours, getBannerCampaigns, getSiteStatus, getWebsiteConfig } from "@/lib/public-site";
import { SiteUnavailable } from "@/components/public/site-unavailable";
import { formatCurrency } from "@/lib/utils";
import { isDemoSlug } from "@/lib/demo/constants";
import { getDemoPanelInfo } from "@/lib/demo/data";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface AgencyLayoutProps {
  children: React.ReactNode;
  params: Promise<{ agencySlug: string }>;
}

/** The root layout's metadata only declares TURVENTA's own favicon — an
 * agency's uploaded favicon (Website Studio → Tasarım) never reached the
 * page at all because nothing here ever set `icons`. A page/layout's own
 * `generateMetadata` overrides the inherited one for that field, so this is
 * the one place that needs to read the agency's theme and apply it. Falls
 * back to the platform favicon when the agency hasn't uploaded one. */
export async function generateMetadata({ params }: AgencyLayoutProps): Promise<Metadata> {
  const { agencySlug } = await params;
  // The built-in showcase is a sales demo, not content worth indexing.
  const demoRobots: Metadata = isDemoSlug(agencySlug) ? { robots: { index: false, follow: false } } : {};
  const siteStatus = await getSiteStatus(agencySlug);
  if (siteStatus?.state === "unavailable") {
    return { title: siteStatus.agency?.name, robots: { index: false, follow: false } };
  }
  const config = await getWebsiteConfig(agencySlug);
  const faviconUrl = config?.theme.faviconUrl;
  if (!faviconUrl) return demoRobots;
  return { ...demoRobots, icons: { icon: faviconUrl } };
}

export default async function AgencyLayout({ children, params }: AgencyLayoutProps) {
  const { agencySlug } = await params;

  // A site whose subscription has run out shows a closed-for-now page
  // instead of any of its content.
  const siteStatus = await getSiteStatus(agencySlug);
  if (siteStatus?.state === "unavailable" && siteStatus.agency) {
    return <SiteUnavailable agency={siteStatus.agency} />;
  }

  const [agency, config, tours, campaigns] = await Promise.all([
    getAgencyBySlug(agencySlug),
    getWebsiteConfig(agencySlug),
    getAgencyTours(agencySlug),
    getBannerCampaigns(agencySlug),
  ]);

  if (!agency) {
    notFound();
  }

  const demoInfo = isDemoSlug(agencySlug) ? await getDemoPanelInfo(agencySlug) : null;
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const navItems = config?.navItems ?? [];

  // The most prominent live campaign becomes the site-wide announcement.
  const featuredCampaign = campaigns[0];
  const announcement = featuredCampaign
    ? {
        text: `${featuredCampaign.name} — ${
          featuredCampaign.discountType === "percentage"
            ? `%${featuredCampaign.discountValue}`
            : formatCurrency(featuredCampaign.discountValue)
        } indirim`,
        href: `/agency/${agencySlug}/kampanyalar`,
        endAt: featuredCampaign.endAt,
      }
    : null;

  return (
    <PublicSiteLayout
      agency={agency}
      theme={theme}
      navItems={navItems}
      announcement={announcement}
      popularTours={tours.slice(0, 4)}
      showTurventaCredit={config?.branding?.showTurventaCredit !== false}
      demoInfo={demoInfo}
    >
      {children}
    </PublicSiteLayout>
  );
}
