import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CREDITS_NOTE, CreditsList } from "@/components/public/demo/credits-list";
import { PageBanner } from "@/components/public/page-banner";
import { isDemoSlug } from "@/lib/demo/constants";
import { getDemoPanelInfo } from "@/lib/demo/data";
import { getAgencyBySlug, getWebsiteConfig, notFoundMetadata } from "@/lib/public-site";
import { DEFAULT_WEBSITE_THEME } from "@/lib/website-theme";

interface CreditsPageProps {
  params: Promise<{ agencySlug: string }>;
}

export async function generateMetadata({ params }: CreditsPageProps): Promise<Metadata> {
  const { agencySlug } = await params;
  const agency = await getAgencyBySlug(agencySlug);
  if (!agency || !isDemoSlug(agencySlug)) return notFoundMetadata(agencySlug);
  return { title: `Fotoğraf Kaynakları | ${agency.name}`, robots: { index: false } };
}

/** Demo sites only: the photographers and licenses of the photographs this demo shows. */
export default async function DemoPhotoCreditsPage({ params }: CreditsPageProps) {
  const { agencySlug } = await params;
  if (!isDemoSlug(agencySlug)) notFound();
  const [agency, config, info] = await Promise.all([getAgencyBySlug(agencySlug), getWebsiteConfig(agencySlug), getDemoPanelInfo(agencySlug)]);
  if (!agency || !info) notFound();

  return (
    <>
      <PageBanner
        title="Fotoğraf kaynakları"
        subtitle={agency.name}
        theme={config?.theme ?? DEFAULT_WEBSITE_THEME}
        crumbs={[{ label: "Ana Sayfa", href: `/agency/${agencySlug}` }, { label: "Fotoğraf kaynakları" }]}
      />
      <section className="container max-w-3xl py-10">
        <p className="text-sm text-muted">{CREDITS_NOTE}</p>
        <CreditsList credits={info.credits} className="mt-6 space-y-2.5" itemClassName="text-sm leading-snug" />
      </section>
    </>
  );
}
