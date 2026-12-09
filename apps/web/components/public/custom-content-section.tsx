import type { CustomContentSectionConfig, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";

interface CustomContentSectionProps {
  config: CustomContentSectionConfig;
  theme: WebsiteTheme;
}

export function CustomContentSection({ config, theme }: CustomContentSectionProps) {
  if (!config.heading && !config.body) return null;
  const imageFirst = config.imagePosition === "left";

  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className={imageFirst && config.imageUrl ? "order-2 lg:order-2" : "order-2 lg:order-1"}>
          {config.heading ? (
            <h2
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
              style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
            >
              {config.heading}
            </h2>
          ) : null}
          <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-muted">{config.body}</p>
        </div>
        {config.imageUrl ? (
          <div className={imageFirst ? "order-1 lg:order-1" : "order-1 lg:order-2"}>
            <div className="aspect-[4/3] overflow-hidden shadow-card" style={{ borderRadius: "var(--radius-card)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={config.imageUrl} alt="" className="h-full w-full object-cover" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
