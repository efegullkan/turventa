import type { Metadata } from "next";
import { AgencyAbout } from "@/components/public/agency-about";
import { PageBanner } from "@/components/public/page-banner";
import { SectionRenderer } from "@/components/public/section-renderer";
import { getAgencyBySlug, getAgencyTours, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface AboutPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);
  return { title: `Hakkımızda | ${agency.name}` };
}

export default async function AgencyAboutPage({ params }: AboutPageProps) {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [tours, config] = await Promise.all([getAgencyTours(agencySlug), getWebsiteConfig(agencySlug)]);
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const bannerImage = tours.find((tour) => tour.coverImageUrl)?.coverImageUrl;
  // The agency's own stats, "why us", gallery and FAQ blocks round the page out.
  const extraSections = (config?.sections ?? []).filter(
    (section) => section.isVisible && ["stats", "why_us", "gallery", "faq"].includes(section.type)
  );

  return (
    <>
      <PageBanner
        title="Hakkımızda"
        subtitle={`${agency.name} ile daha yakından tanışın.`}
        image={bannerImage}
        theme={theme}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Hakkımızda" }]}
      />
      <AgencyAbout agency={agency} tours={tours} theme={theme} />
      {extraSections.map((section) => (
        <SectionRenderer key={section.id} section={section} agency={agency} tours={tours} theme={theme} />
      ))}
    </>
  );
}
