import Link from "next/link";
import type { AgencyDTO, PromoSectionConfig, WebsiteTheme } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { sectionSpacing } from "@/lib/website-theme";
import { DotGridPattern } from "./decorative";

interface AgencyCtaBandProps {
  agency: AgencyDTO;
  config: PromoSectionConfig;
  theme: WebsiteTheme;
}

function resolveHref(agencySlug: string, target: string): string {
  if (target.startsWith("/agency/") || target.startsWith("http://") || target.startsWith("https://")) return target;
  return `/agency/${agencySlug}${target.startsWith("/") ? target : `/${target}`}`;
}

export function AgencyCtaBand({ agency, config, theme }: AgencyCtaBandProps) {
  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container">
        <div
          className="relative flex flex-col items-center gap-6 overflow-hidden px-6 py-14 text-center sm:px-16"
          style={{ backgroundColor: "var(--agency-secondary)", borderRadius: "var(--radius-card)" }}
        >
          {config.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          ) : (
            <DotGridPattern id="cta-dots" className="text-white/[0.06]" />
          )}
          <h2
            className="relative z-10 max-w-xl text-2xl font-semibold tracking-tight text-white sm:text-4xl"
            style={{ fontFamily: "var(--font-heading-active)" }}
          >
            {config.heading || "Tatilinizi planlamaya hazır mısınız?"}
          </h2>
          <p className="relative z-10 max-w-md text-sm text-white/70 sm:text-base">
            {config.description || `${agency.name} ekibi, size en uygun rotayı bulmak için burada.`}
          </p>
          <div className="relative z-10 flex flex-wrap justify-center gap-4">
            <Link href={resolveHref(agency.slug, config.buttonTarget || "/turlar")}>
              <Button
                size="lg"
                style={{ backgroundColor: "var(--agency-primary)", borderRadius: "var(--radius-button)" }}
                className="text-white hover:brightness-90"
              >
                {config.buttonLabel || "Turları İncele"}
              </Button>
            </Link>
            <Link href={`/agency/${agency.slug}/iletisim`}>
              <Button
                size="lg"
                style={{ borderRadius: "var(--radius-button)" }}
                className="border border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                İletişime Geç
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
