import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { PageBanner } from "@/components/public/page-banner";
import { agencyCustomerNotice } from "@/lib/legal-content";
import { COMPANY } from "@/lib/legal";
import { getAgencyBySlug, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface PrivacyPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: PrivacyPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency) return notFoundMetadata(agencySlug);
  return { title: `Gizlilik ve KVKK | ${agency.name}` };
}

/** What a visitor is told about their data on this agency's site: the agency is the data controller. */
export default async function AgencyPrivacyPage({ params }: PrivacyPageProps) {
  const { agencySlug } = await params;
  const [agency, config] = await Promise.all([getAgencyBySlug(agencySlug), getWebsiteConfig(agencySlug)]);
  if (!agency) return null;

  const doc = agencyCustomerNotice(agency, COMPANY);

  return (
    <>
      <PageBanner
        title={doc.title}
        subtitle={agency.name}
        theme={config?.theme ?? DEFAULT_WEBSITE_THEME}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Gizlilik ve KVKK" }]}
      />
      <LegalDocumentView compact doc={doc} related={[{ href: "/cerez-politikasi", label: "Çerez Politikası" }]} />
    </>
  );
}
