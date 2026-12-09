import Link from "next/link";
import type { PackageDTO } from "@turventa/shared";
import { PricingPlans } from "./pricing-plans";
import { SectionHeading } from "./section-heading";

/** Real plans, read from the same packages the platform admin manages. */
export function PricingSection({ packages }: { packages: PackageDTO[] }) {
  return (
    <section id="fiyatlandirma" className="relative scroll-mt-20 overflow-hidden bg-white py-20 sm:py-28">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(79,107,255,0.10),transparent_70%)]"
      />
      <div className="container relative">
        <SectionHeading
          eyebrow="Fiyatlandırma"
          title="Acentenizin büyüklüğüne uygun plan"
          subtitle="Gizli ücret yok. Her planda markalı web siteniz ve online rezervasyon sisteminiz dahildir — ihtiyacınızı seçin, size uygun planı gösterelim."
        />
      </div>
      <div className="relative mt-4">
        <PricingPlans packages={packages} />
      </div>
      <p className="relative mt-10 text-center text-sm text-muted">
        Planları ayrı sayfada görmek için{" "}
        <Link href="/pricing" className="font-semibold text-brand hover:underline">
          fiyatlandırma sayfasına
        </Link>{" "}
        göz atın.
      </p>
    </section>
  );
}
