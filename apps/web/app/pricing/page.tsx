import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingFAQSection } from "@/components/marketing/faq-section";
import { CtaBand } from "@/components/marketing/cta-band";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { DotGridPattern } from "@/components/public/decorative";
import { getPublicPackages } from "@/lib/public-packages";

export const metadata: Metadata = {
  title: "Fiyatlandırma",
  description: "Acentenizin büyüklüğüne uygun Turventa planını seçin — gizli ücret yok, istediğiniz zaman iptal edin.",
};

const trustPoints = ["Kredi kartı gerekmez", "Dakikalar içinde kurulum", "İstediğiniz zaman iptal edin"];

export default async function PricingPage() {
  const packages = await getPublicPackages();

  return (
    <>
      <MarketingHeader />
      <main>
        <section className="relative overflow-hidden border-b border-border bg-surface py-16 sm:py-20">
          <DotGridPattern id="pricing-dots" className="pointer-events-none absolute inset-0 text-dark/[0.035]" />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-brand/15 blur-3xl"
          />
          <div className="container relative text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-dark sm:text-4xl">
              Acentenize uygun planı seçin
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted sm:text-lg">
              Büyüme aşamanıza göre esnek planlarla Turventa&apos;yı kullanmaya başlayın — her planda
              markalı web siteniz ve online rezervasyon sisteminiz dahil.
            </p>
            <div className="mt-6 flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center sm:gap-5">
              {trustPoints.map((point) => (
                <span key={point} className="inline-flex items-center gap-1.5 text-xs text-muted sm:text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
                  {point}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <PricingPlans packages={packages} />
        </section>

        <MarketingFAQSection />
        <CtaBand />
      </main>
      <MarketingFooter />
    </>
  );
}
