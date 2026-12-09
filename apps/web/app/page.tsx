import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { Hero } from "@/components/marketing/hero";
import { BookingJourney } from "@/components/marketing/booking-journey";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { FeatureTour } from "@/components/marketing/feature-tour";
import { WebsiteShowcase } from "@/components/marketing/website-showcase";
import { Comparison } from "@/components/marketing/comparison";
import { PricingSection } from "@/components/marketing/pricing-section";
import { MarketingFAQSection } from "@/components/marketing/faq-section";
import { CtaBand } from "@/components/marketing/cta-band";
import { MarketingPlansProvider } from "@/components/marketing/plans-context";
import type { PackageDTO } from "@turventa/shared";
import { getPublicPackages } from "@/lib/public-packages";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: { canonical: getSiteUrl() },
};

function buildStructuredData(packages: PackageDTO[]) {
  const cheapest = [...packages].sort((x, y) => x.monthlyPrice - y.monthlyPrice)[0];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Turventa",
        url: getSiteUrl(),
        logo: `${getSiteUrl()}/brand/turventa-logo.png`,
      },
      {
        "@type": "SoftwareApplication",
        name: "Turventa",
        url: getSiteUrl(),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description:
          "Seyahat acenteleri için tur yönetimi, online rezervasyon, markalı web sitesi, müşteri yönetimi, kampanya ve raporlama sunan dijital satış platformu.",
        ...(cheapest
          ? {
              offers: {
                "@type": "Offer",
                name: cheapest.name,
                price: String(cheapest.monthlyPrice),
                priceCurrency: cheapest.currency,
              },
            }
          : {}),
      },
    ],
  };
}

export default async function HomePage() {
  const packages = await getPublicPackages();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildStructuredData(packages)) }}
      />
      <MarketingHeader />
      <MarketingPlansProvider packages={packages}>
      <main>
        <Hero />
        <BookingJourney />
        <HowItWorks />
        <FeatureTour />
        <WebsiteShowcase />
        <Comparison />
        <PricingSection packages={packages} />
        <MarketingFAQSection />
        <CtaBand />
      </main>
      </MarketingPlansProvider>
      <MarketingFooter />
    </>
  );
}
