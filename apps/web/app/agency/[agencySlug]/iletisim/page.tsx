import type { Metadata } from "next";
import { ContactPage } from "@/components/public/contact-page";
import { PageBanner } from "@/components/public/page-banner";
import { getAgencyBySlug, getAgencyTours, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface ContactPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);
  return { title: `İletişim | ${agency.name}` };
}

export default async function AgencyContactPage({ params }: ContactPageProps) {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return null;

  const [tours, config] = await Promise.all([getAgencyTours(agencySlug), getWebsiteConfig(agencySlug)]);
  const theme = config?.theme ?? DEFAULT_WEBSITE_THEME;
  const bannerImage = tours.find((tour) => tour.coverImageUrl)?.coverImageUrl;

  return (
    <>
      <PageBanner
        title="İletişim"
        subtitle="Sorularınız ve rezervasyon talepleriniz için bize ulaşın."
        image={bannerImage}
        theme={theme}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "İletişim" }]}
      />
      <ContactPage agency={agency} theme={theme} />
    </>
  );
}
