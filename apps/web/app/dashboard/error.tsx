"use client";

import { ErrorPanel } from "@/components/ui/error-panel";

/** An error inside one dashboard screen: the sidebar and top bar stay, only the content is replaced. */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPanel
      error={error}
      reset={reset}
      message="Bu ekran yüklenirken bir sorun oluştu. Verileriniz etkilenmedi; tekrar deneyebilir veya genel bakışa dönebilirsiniz."
      homeHref="/dashboard"
      homeLabel="Genel bakışa dön"
    />
  );
}
