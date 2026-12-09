import type { AgencyDTO, TourDTO, WebsiteNavItemDTO, WebsiteTheme } from "@turventa/shared";
import { themeToCssVars } from "@/lib/website-theme";
import { CustomerAuthProvider } from "@/lib/customer-auth-context";
import { PublicTopBar } from "./public-topbar";
import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { ScrollToTopButton } from "./scroll-to-top-button";
import { WhatsAppButton } from "./whatsapp-button";
import { PageViewTracker } from "./page-view-tracker";
import { ConsentBanner } from "./consent-banner";
import { isDemoSlug } from "@/lib/demo/constants";
import { DemoRibbon } from "./demo/demo-ribbon";
import { DemoCreditsBar } from "./demo/demo-credits-bar";
import { DemoControlPanel } from "./demo/demo-control-panel";
import type { DemoPanelInfo } from "@/lib/demo/data";

interface PublicSiteLayoutProps {
  agency: AgencyDTO;
  theme: WebsiteTheme;
  navItems: WebsiteNavItemDTO[];
  announcement?: { text: string; href: string; endAt: string } | null;
  popularTours?: TourDTO[];
  showTurventaCredit?: boolean;
  /** Set on demo sites: powers the "customize this site" panel. */
  demoInfo?: DemoPanelInfo | null;
  children: React.ReactNode;
}

/**
 * Shell for every agency storefront page. Exposes the agency's full
 * Website Studio theme (colors, fonts, radius) as CSS custom properties so
 * child components can style dynamically (e.g.
 * `style={{ backgroundColor: "var(--agency-primary)" }}`) instead of
 * hardcoding any single agency's palette or any one fixed design.
 */
export function PublicSiteLayout({ agency, theme, navItems, announcement, popularTours, showTurventaCredit = true, demoInfo, children }: PublicSiteLayoutProps) {
  return (
    <CustomerAuthProvider agencySlug={agency.slug}>
      <PageViewTracker agencySlug={agency.slug} />
      <div
        data-agency-site
        data-direction={theme.designDirection}
        className="flex min-h-screen flex-col bg-white"
        style={{ ...themeToCssVars(theme), fontFamily: "var(--font-body-active)" } as React.CSSProperties}
      >
        {isDemoSlug(agency.slug) ? <DemoRibbon agencyName={demoInfo && demoInfo.categoryName ? agency.name : undefined} /> : null}
        <PublicTopBar agency={agency} announcement={announcement ?? null} />
        <PublicHeader agency={agency} navItems={navItems} logoUrl={theme.logoUrl} theme={theme} />
        <main className="flex-1">{children}</main>
        <PublicFooter agency={agency} navItems={navItems} logoUrl={theme.logoUrl} theme={theme} popularTours={popularTours} showTurventaCredit={showTurventaCredit} />
        {isDemoSlug(agency.slug) ? <DemoCreditsBar agencySlug={agency.slug} /> : null}
        <ScrollToTopButton />
        <WhatsAppButton agency={agency} />
        <ConsentBanner agencySlug={agency.slug} />
        {isDemoSlug(agency.slug) && demoInfo ? <DemoControlPanel theme={theme} info={demoInfo} /> : null}
      </div>
    </CustomerAuthProvider>
  );
}
