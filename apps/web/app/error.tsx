"use client";

import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { ErrorPanel } from "@/components/ui/error-panel";

/** Catches an error in any page that has no closer boundary (the marketing site, sign-in, legal pages…). */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <MarketingHeader />
      <main className="bg-white">
        <ErrorPanel error={error} reset={reset} fullPage />
      </main>
      <MarketingFooter />
    </>
  );
}
