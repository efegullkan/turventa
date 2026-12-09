import type { Metadata } from "next";
import { Fragment } from "react";
import { SectionRenderer } from "@/components/public/section-renderer";
import { CampaignsSection } from "@/components/public/campaigns-section";
import { TrustBar } from "@/components/public/trust-bar";
import { UpcomingDepartures } from "@/components/public/upcoming-departures";
import { BlogPreview } from "@/components/public/blog-preview";
import {
  getAgencyBySlug,
  getAgencyTours,
  getBannerCampaigns,
  getTourDiscounts,
  getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface AgencyHomeProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: AgencyHomeProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const [agency, config] = await Promise.all([getAgencyBySlug(agencySlug), getWebsiteConfig(agencySlug)]);
  if (!agency) return notFoundMetadata(agencySlug);

  const pageMeta = config?.pages.home;
  const description =
    pageMeta?.seoDescription || agency.description || `${agency.name} ile unutulmaz bir seyahat deneyimi yaşayın.`;

  return {
    title: pageMeta?.seoTitle || agency.name,
    description,
    openGraph: {
      title: pageMeta?.seoTitle || agency.name,
      description,
      images: agency.logoUrl ? [agency.logoUrl] : undefined,
    },
  };
}

export default async function AgencyHomePage({ params }: AgencyHomeProps) {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [tours, config, bannerCampaigns] = await Promise.all([
    getAgencyTours(agencySlug),
    getWebsiteConfig(agencySlug),
    getBannerCampaigns(agencySlug),
  ]);
  const discounts = await getTourDiscounts(
    agencySlug,
    tours.map((tour) => tour.id)
  );
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const sections = config?.sections ?? [];

  // Kampanyalar bölümü, "Popüler Gezi Noktaları" (destinations) bölümünün hemen
  // altında gösterilir; o bölüm yoksa öne çıkan turların altına, hiçbiri yoksa
  // sayfanın sonuna eklenir.
  const findVisible = (type: string) => sections.findIndex((section) => section.isVisible && section.type === type);
  const anchorIndex = findVisible("destinations") !== -1 ? findVisible("destinations") : findVisible("featured_tours");
  const heroIndex = findVisible("hero");
  // Yaklaşan kalkışlar, öne çıkan turların hemen ardından (yoksa hero'dan sonra) gelir.
  const departuresIndex = findVisible("featured_tours") !== -1 ? findVisible("featured_tours") : heroIndex;

  return (
    <>
      {sections.map((section, index) => (
        <Fragment key={section.id}>
          <SectionRenderer section={section} agency={agency} tours={tours} theme={theme} discounts={discounts} />
          {index === heroIndex ? <TrustBar tours={tours} /> : null}
          {index === departuresIndex ? <UpcomingDepartures agencySlug={agencySlug} tours={tours} theme={theme} /> : null}
          {index === anchorIndex ? (
            <CampaignsSection agencySlug={agencySlug} campaigns={bannerCampaigns} theme={theme} />
          ) : null}
        </Fragment>
      ))}
      {anchorIndex === -1 ? (
        <CampaignsSection agencySlug={agencySlug} campaigns={bannerCampaigns} theme={theme} />
      ) : null}
      <BlogPreview agencySlug={agencySlug} theme={theme} />
    </>
  );
}
