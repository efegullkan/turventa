import type { Metadata } from "next";
import { PageBanner } from "@/components/public/page-banner";
import { ToursSearchGrid } from "@/components/public/tours-search-grid";
import { getAgencyBySlug, getAgencyTours, getTourDiscounts, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface ToursPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: ToursPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);
  return { title: `Turlar | ${agency.name}`, description: `${agency.name} turlarını keşfedin.` };
}

export default async function AgencyToursPage({ params }: ToursPageProps) {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [tours, config] = await Promise.all([getAgencyTours(agencySlug), getWebsiteConfig(agencySlug)]);
  const discounts = await getTourDiscounts(agencySlug, tours.map((t) => t.id));
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const bannerImage = tours.find((tour) => tour.coverImageUrl)?.coverImageUrl;

  return (
    <>
      <PageBanner
        title="Turlarımız"
        subtitle={`${agency.name} güvencesiyle özenle hazırlanmış turları inceleyin.`}
        image={bannerImage}
        theme={theme}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Turlar" }]}
      />

      <div className="container py-10 sm:py-12">
        <ToursSearchGrid agencySlug={agencySlug} tours={tours} theme={theme} discounts={discounts} />
      </div>
    </>
  );
}
