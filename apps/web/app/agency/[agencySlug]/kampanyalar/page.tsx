import type { Metadata } from "next";
import { PageBanner } from "@/components/public/page-banner";
import { CampaignsSection } from "@/components/public/campaigns-section";
import { EmptyState } from "@/components/ui/empty-state";
import { getAgencyBySlug, getPublicCampaigns, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";
import { Tag } from "lucide-react";

interface CampaignsPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: CampaignsPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);
  return { title: `Kampanyalar | ${agency.name}`, description: `${agency.name} güncel kampanya ve indirimlerini keşfedin.` };
}

export default async function AgencyCampaignsPage({ params }: CampaignsPageProps) {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [campaigns, config] = await Promise.all([getPublicCampaigns(agencySlug), getWebsiteConfig(agencySlug)]);
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;

  return (
    <>
      <PageBanner
        title="Kampanyalar"
        subtitle={`${agency.name} güncel kampanya ve indirimlerini buradan takip edin.`}
        theme={theme}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Kampanyalar" }]}
      />

      {campaigns.length === 0 ? (
        <div className="container py-16 sm:py-20">
          <EmptyState
            icon={<Tag className="h-5 w-5" />}
            title="Şu anda aktif kampanya yok"
            description="Yeni kampanyalar eklendiğinde burada listelenecek."
          />
        </div>
      ) : (
        <CampaignsSection agencySlug={agencySlug} campaigns={campaigns} theme={theme} hideHeading layout="grid" detailed />
      )}
    </>
  );
}
