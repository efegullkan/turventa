import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { FeatureTour } from "@/components/marketing/feature-tour";
import { WebsiteShowcase } from "@/components/marketing/website-showcase";
import { Comparison } from "@/components/marketing/comparison";
import { CtaBand } from "@/components/marketing/cta-band";

export const metadata: Metadata = {
  title: "Özellikler",
  description: "Turventa'nın acentenize sunduğu tur yönetimi, rezervasyon, CRM, kampanya, raporlama ve ekip yetkilendirme özellikleri.",
};

export default function FeaturesPage() {
  return (
    <>
      <MarketingHeader />
      <main>
        <FeatureTour />
        <WebsiteShowcase />
        <Comparison />
        <CtaBand />
      </main>
      <MarketingFooter />
    </>
  );
}
