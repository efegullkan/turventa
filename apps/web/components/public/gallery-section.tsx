import type { GallerySectionConfig, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";

interface GallerySectionProps {
  config: GallerySectionConfig;
  theme: WebsiteTheme;
}

export function GallerySection({ config, theme }: GallerySectionProps) {
  if (config.images.length === 0) return null;

  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container">
        {config.heading ? (
          <h2
            className="mb-8 text-2xl font-semibold tracking-tight sm:text-3xl"
            style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
          >
            {config.heading}
          </h2>
        ) : null}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {config.images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              className="aspect-square overflow-hidden"
              style={{ borderRadius: "var(--radius-card)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt}
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
