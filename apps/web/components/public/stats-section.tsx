import type { StatsSectionConfig, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";
import { CountUp, Reveal } from "./motion";

interface StatsSectionProps {
  config: StatsSectionConfig;
  theme: WebsiteTheme;
}

/** Figures entered directly by the agency about their own business — never
 * generated or inferred by Website Studio itself. */
/** The grid column count tracks how many stats there actually are, so 2
 * items end up evenly centered instead of pinned to the left two slots of
 * a 4-column grid meant for 4. */
function gridClassFor(count: number): string {
  if (count === 1) return "grid-cols-1 max-w-[220px]";
  if (count === 2) return "grid-cols-2 max-w-md";
  if (count === 3) return "grid-cols-3 max-w-2xl";
  return "grid-cols-2 sm:grid-cols-4";
}

export function StatsSection({ config, theme }: StatsSectionProps) {
  if (config.items.length === 0) return null;

  const direction = theme.designDirection;
  const valueClass =
    direction === "premium_travel"
      ? "font-display text-4xl italic sm:text-5xl"
      : direction === "adventure_discovery"
        ? "text-3xl font-extrabold sm:text-4xl"
        : "font-display text-3xl font-semibold sm:text-4xl";
  const labelClass =
    direction === "premium_travel"
      ? "mt-3 text-xs uppercase tracking-[0.2em] text-muted"
      : direction === "adventure_discovery"
        ? "mt-1.5 text-sm font-bold uppercase tracking-wide text-muted"
        : "mt-2 text-sm text-muted";

  return (
    <section className={sectionSpacing(theme)} style={{ backgroundColor: "var(--agency-bg)" }}>
      <div className="container">
        {config.heading ? (
          <h2
            className="mb-10 text-center text-2xl font-semibold tracking-tight sm:text-3xl"
            style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
          >
            {config.heading}
          </h2>
        ) : null}
        <div
          className={`mx-auto grid gap-6 ${gridClassFor(config.items.length)} ${
            direction === "premium_travel" ? "divide-x divide-dark/10" : ""
          }`}
        >
          {config.items.map((item, index) => (
            <Reveal key={`${item.label}-${index}`} delay={index * 120} className="text-center">
              <p className={valueClass} style={{ color: "var(--agency-primary)" }}>
                <CountUp value={item.value} />
              </p>
              <p className={labelClass}>{item.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
