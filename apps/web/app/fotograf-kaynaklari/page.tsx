import type { Metadata } from "next";
import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { CREDITS_NOTE, CreditsList } from "@/components/public/demo/credits-list";
import { buildAllCredits } from "@/lib/demo/engine";

export const metadata: Metadata = {
  title: "Fotoğraf Kaynakları",
  description: "Turventa demo sitelerinde kullanılan örnek fotoğrafların sahipleri ve lisansları.",
};

/** Every photograph the demo sites and the dashboard demo can show, with its photographer and license. */
export default function PhotoCreditsPage() {
  const credits = buildAllCredits();
  return (
    <>
      <MarketingHeader />
      <main className="bg-white py-14 sm:py-20">
        <div className="container max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">Fotoğraf kaynakları</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-dark sm:text-4xl">Demo fotoğraflarının sahipleri</h1>
          <p className="mt-3 text-base text-muted">{CREDITS_NOTE}</p>
          <p className="mt-3 text-sm text-muted">
            Bir fotoğrafın kaldırılmasını isterseniz lütfen <Link href="/destek" className="font-medium text-brand hover:underline">bize yazın</Link>; en kısa sürede değerlendirilir.
          </p>
          <p className="mt-6 text-sm font-semibold text-dark">{credits.length} fotoğraf</p>
          <CreditsList credits={credits} className="mt-3 space-y-2.5" itemClassName="text-sm leading-snug" />
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
