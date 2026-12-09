import type {
  WebsiteBodyFont,
  WebsiteCardStyle,
  WebsiteCornerRadius,
  WebsiteHeadingFont,
  WebsiteSpacingDensity,
  WebsiteTheme,
} from "@turventa/shared";

/** Mirrors apps/api/src/utils/website-theme.ts DEFAULT_THEME exactly — the
 * fallback used whenever the public website config endpoint is unreachable
 * (e.g. the API is briefly down), so the storefront still renders with
 * TURVENTA's own current look instead of breaking. */
export const DEFAULT_WEBSITE_THEME: WebsiteTheme = {
  designDirection: "modern_travel",
  logoUrl: null,
  logoDarkUrl: null,
  faviconUrl: null,
  primaryColor: "#4F6BFF",
  secondaryColor: "#172554",
  accentColor: "#4F6BFF",
  backgroundColor: "#FFFFFF",
  headingTextColor: "#101828",
  bodyTextColor: "#475467",
  buttonStyle: "rounded",
  cornerRadius: "lg",
  cardStyle: "shadow",
  contentWidth: "normal",
  spacingDensity: "comfortable",
  headingFont: "fraunces",
  bodyFont: "inter",
};

const RADIUS_VALUES: Record<WebsiteCornerRadius, string> = {
  none: "0px",
  sm: "6px",
  md: "10px",
  lg: "16px",
  full: "9999px",
};

/** Max width of the storefront's content column, driven by the agency's
 * Website Studio "content width" setting and applied to every `.container`
 * inside the public site (see `[data-agency-site] .container` in
 * globals.css) — so large screens use real horizontal space instead of a
 * narrow centered strip. */
const SITE_MAX_WIDTHS: Record<WebsiteTheme["contentWidth"], string> = {
  narrow: "1200px",
  normal: "1440px",
  wide: "1600px",
};

const HEADING_FONT_VARS: Record<WebsiteHeadingFont, string> = {
  fraunces: "var(--font-display)",
  playfair: "var(--font-playfair)",
  inter: "var(--font-sans)",
};

const BODY_FONT_VARS: Record<WebsiteBodyFont, string> = {
  inter: "var(--font-sans)",
  workSans: "var(--font-work-sans)",
};

/** Everything expressible as a pure CSS value — colors, fonts, radius —
 * applied once at the top of the public site tree so every section just
 * reads `var(--agency-primary)` etc. the same way they already did before
 * Website Studio existed. */
export function themeToCssVars(theme: WebsiteTheme): React.CSSProperties {
  return {
    "--agency-primary": theme.primaryColor,
    "--agency-secondary": theme.secondaryColor,
    "--agency-accent": theme.accentColor,
    "--agency-bg": theme.backgroundColor,
    "--agency-heading-color": theme.headingTextColor,
    "--agency-body-color": theme.bodyTextColor,
    "--radius-button":
      theme.buttonStyle === "pill" ? "9999px" : theme.buttonStyle === "square" ? "2px" : RADIUS_VALUES[theme.cornerRadius],
    "--radius-card": RADIUS_VALUES[theme.cornerRadius],
    "--font-heading-active": HEADING_FONT_VARS[theme.headingFont],
    "--font-body-active": BODY_FONT_VARS[theme.bodyFont],
    "--site-max-width": SITE_MAX_WIDTHS[theme.contentWidth],
  } as React.CSSProperties;
}

const SPACING_CLASSES: Record<WebsiteSpacingDensity, string> = {
  compact: "py-10 sm:py-14",
  comfortable: "py-14 sm:py-20",
  spacious: "py-20 sm:py-28",
};

export function sectionSpacing(theme: WebsiteTheme): string {
  return SPACING_CLASSES[theme.spacingDensity];
}

const CARD_CLASSES: Record<WebsiteCardStyle, string> = {
  flat: "border-0 shadow-none bg-surface",
  bordered: "border border-border shadow-none bg-white",
  shadow: "border-0 shadow-card bg-white",
};

export function cardStyleClasses(theme: WebsiteTheme): string {
  return CARD_CLASSES[theme.cardStyle];
}

const CONTENT_WIDTH_CLASSES: Record<WebsiteTheme["contentWidth"], string> = {
  narrow: "max-w-4xl",
  normal: "max-w-6xl",
  wide: "max-w-7xl",
};

export function contentWidthClass(theme: WebsiteTheme): string {
  return CONTENT_WIDTH_CLASSES[theme.contentWidth];
}
