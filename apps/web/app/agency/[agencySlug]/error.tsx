"use client";

import { useParams } from "next/navigation";
import { ErrorPanel } from "@/components/ui/error-panel";

/** An error inside one storefront page: the agency's own header and footer stay around it. */
export default function AgencyError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ agencySlug: string }>();
  return (
    <ErrorPanel
      error={error}
      reset={reset}
      message="Bu sayfa şu anda yüklenemedi. Lütfen tekrar deneyin ya da ana sayfaya dönün."
      homeHref={`/agency/${params.agencySlug}`}
      homeLabel="Ana sayfaya dön"
      fullPage
    />
  );
}
