import type {
  AboutSectionConfig,
  AgencyDTO,
  CategoriesSectionConfig,
  ContactSectionConfig,
  CustomContentSectionConfig,
  DestinationsSectionConfig,
  FaqSectionConfig,
  FeaturedToursSectionConfig,
  GallerySectionConfig,
  HeroSectionConfig,
  PromoSectionConfig,
  StatsSectionConfig,
  TourDisplayDiscountDTO,
  TourDTO,
  WebsiteSectionDTO,
  WebsiteTheme,
  WhatsappCtaSectionConfig,
  WhyUsSectionConfig,
} from "@turventa/shared";
import { HeroSection } from "./hero-section";
import { DestinationSearchBar } from "./destination-search-bar";
import { FeaturedTours } from "./featured-tours";
import { CategoryShowcase } from "./category-showcase";
import { DestinationShowcase } from "./destination-showcase";
import { AgencyCtaBand } from "./agency-cta-band";
import { AgencyAbout } from "./agency-about";
import { WhyUsSection } from "./why-us-section";
import { StatsSection } from "./stats-section";
import { GallerySection } from "./gallery-section";
import { FAQSection } from "./faq-section";
import { WhatsappCtaSection } from "./whatsapp-cta-section";
import { ContactSection } from "./contact-section";
import { CustomContentSection } from "./custom-content-section";

interface SectionRendererProps {
  section: WebsiteSectionDTO;
  agency: AgencyDTO;
  tours: TourDTO[];
  theme: WebsiteTheme;
  discounts?: Record<string, TourDisplayDiscountDTO>;
}

/** The single place that maps a stored section's `type` to the component
 * that renders it. Unknown/future types render nothing rather than
 * crashing the page — the server already rejects unknown types at write
 * time (see website-sections.ts), so this is just defense in depth. */
export function SectionRenderer({ section, agency, tours, theme, discounts }: SectionRendererProps) {
  if (!section.isVisible) return null;

  switch (section.type) {
    case "hero": {
      const config = section.config as HeroSectionConfig;
      return (
        <>
          <HeroSection agency={agency} tours={tours} config={config} theme={theme} />
          {config.showSearch && tours.length > 0 ? (
            <div
              className={
                theme.designDirection === "premium_travel"
                  ? "container relative py-10"
                  : "container relative -mt-10 sm:-mt-12"
              }
            >
              <DestinationSearchBar agencySlug={agency.slug} tours={tours} theme={theme} />
            </div>
          ) : null}
        </>
      );
    }
    case "featured_tours":
      return (
        <FeaturedTours
          agencySlug={agency.slug}
          tours={tours}
          config={section.config as FeaturedToursSectionConfig}
          theme={theme}
          discounts={discounts}
        />
      );
    case "categories":
      return (
        <CategoryShowcase
          agencySlug={agency.slug}
          tours={tours}
          config={section.config as CategoriesSectionConfig}
          theme={theme}
        />
      );
    case "destinations":
      return (
        <DestinationShowcase
          agencySlug={agency.slug}
          tours={tours}
          config={section.config as DestinationsSectionConfig}
          theme={theme}
        />
      );
    case "promo":
      return <AgencyCtaBand agency={agency} config={section.config as PromoSectionConfig} theme={theme} />;
    case "about":
      return (
        <AgencyAbout agency={agency} tours={tours} config={section.config as AboutSectionConfig} theme={theme} />
      );
    case "why_us":
      return <WhyUsSection config={section.config as WhyUsSectionConfig} theme={theme} />;
    case "stats":
      return <StatsSection config={section.config as StatsSectionConfig} theme={theme} />;
    case "gallery":
      return <GallerySection config={section.config as GallerySectionConfig} theme={theme} />;
    case "faq":
      return <FAQSection agencySlug={agency.slug} config={section.config as FaqSectionConfig} theme={theme} />;
    case "whatsapp_cta":
      return (
        <WhatsappCtaSection agency={agency} config={section.config as WhatsappCtaSectionConfig} theme={theme} />
      );
    case "contact":
      return <ContactSection agency={agency} config={section.config as ContactSectionConfig} theme={theme} />;
    case "custom_content":
      return <CustomContentSection config={section.config as CustomContentSectionConfig} theme={theme} />;
    default:
      return null;
  }
}
