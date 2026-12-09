import { Award, CalendarCheck, Heart, ShieldCheck, Star, UserCheck } from "lucide-react";
import type { WebsiteTheme, WhyUsSectionConfig } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";
import { DotGridPattern, StampRing } from "./decorative";
import { Reveal } from "./motion";

const ICON_CYCLE = [ShieldCheck, UserCheck, CalendarCheck, Star, Award, Heart];

interface WhyUsSectionProps {
  config: WhyUsSectionConfig;
  theme: WebsiteTheme;
}

export function WhyUsSection({ config, theme }: WhyUsSectionProps) {
  if (config.items.length === 0) return null;

  const direction = theme.designDirection;

  if (direction === "premium_travel") {
    return (
      <section className={sectionSpacing(theme)}>
        <div className="container max-w-4xl">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--agency-primary)" }}>
              Güvence
            </span>
            <h2 className="mt-3 font-display text-3xl italic tracking-tight sm:text-4xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Neden Bizi Tercih Etmelisiniz?"}
            </h2>
          </div>

          <div className="mt-10 divide-y divide-dark/10 border-t border-dark/10">
            {config.items.map((item, index) => (
              <Reveal key={`${item.title}-${index}`} delay={index * 100} className="flex gap-6 py-6 sm:gap-10">
                <span className="font-display text-2xl italic text-muted/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-base font-semibold" style={{ color: "var(--agency-secondary)" }}>
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <section className={sectionSpacing(theme)}>
        <div className="container">
          <div className="max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--agency-primary)" }}>
              Güvence
            </span>
            <h2 className="mt-2 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || "Neden Bizi Tercih Etmelisiniz?"}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {config.items.map((item, index) => {
              const Icon = ICON_CYCLE[index % ICON_CYCLE.length];
              return (
                <Reveal
                  key={`${item.title}-${index}`}
                  delay={index * 110}
                  className="border-2 bg-white p-6 hover:-translate-y-1 hover:shadow-lifted"
                  style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 25%, white)", borderRadius: "var(--radius-card)" }}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: "var(--agency-primary)" }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-extrabold text-dark">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // modern_travel (default)
  return (
    <section className={sectionSpacing(theme)}>
      <div className="container">
        <div className="max-w-xl">
          <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
            Güvence
          </span>
          <h2
            className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
          >
            {config.heading || "Neden Bizi Tercih Etmelisiniz?"}
          </h2>
        </div>

        {/* A self-contained card, not a full-bleed band — sits within the
            page's normal width with its own radius and shadow. */}
        <div
          className="relative mt-10 overflow-hidden shadow-lifted"
          style={{ backgroundColor: "var(--agency-secondary)", borderRadius: "var(--radius-card)" }}
        >
          <DotGridPattern id="why-us-dots" className="text-white/[0.06]" />
          <div className="relative grid grid-cols-1 gap-px bg-white/10 sm:grid-cols-3">
            {config.items.map((item, index) => {
              const Icon = ICON_CYCLE[index % ICON_CYCLE.length];
              return (
                <Reveal
                  key={`${item.title}-${index}`}
                  delay={index * 140}
                  className="group bg-[var(--agency-secondary)] p-8 transition-colors duration-500 hover:bg-white/[0.06]"
                >
                  <div className="relative flex h-16 w-16 items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
                    <StampRing className="text-white/30" />
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-white/75">{item.description}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
