import type { WebsiteDesignDirection, WebsiteTheme } from "@turventa/shared";

/** What a visitor can change on the demo site, kept in one small cookie so the
 * server-rendered storefront re-renders with the new look on refresh. */
export interface DemoCustomization {
  direction?: WebsiteDesignDirection;
  palette?: string;
  radius?: "sharp" | "soft" | "round";
}

export interface DemoPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const DEMO_PALETTES: DemoPalette[] = [
  { id: "okyanus", name: "Okyanus", primary: "#2563EB", secondary: "#0B1F4D", accent: "#38BDF8" },
  { id: "orman", name: "Orman", primary: "#16A34A", secondary: "#0F3D26", accent: "#F59E0B" },
  { id: "gunbatimi", name: "Gün Batımı", primary: "#EA580C", secondary: "#3B1D0F", accent: "#FBBF24" },
  { id: "bordo", name: "Bordo", primary: "#BE123C", secondary: "#3B0A1B", accent: "#F59E0B" },
  { id: "mor", name: "Mor", primary: "#7C3AED", secondary: "#241347", accent: "#F472B6" },
  { id: "petrol", name: "Petrol", primary: "#0F766E", secondary: "#083344", accent: "#FCD34D" },
];

export const DIRECTION_PRESETS: Record<WebsiteDesignDirection, Partial<WebsiteTheme>> = {
  premium_travel: {
    buttonStyle: "square",
    cornerRadius: "sm",
    cardStyle: "flat",
    contentWidth: "wide",
    spacingDensity: "spacious",
    headingFont: "playfair",
    bodyFont: "inter",
  },
  modern_travel: {
    buttonStyle: "rounded",
    cornerRadius: "lg",
    cardStyle: "shadow",
    contentWidth: "normal",
    spacingDensity: "comfortable",
    headingFont: "fraunces",
    bodyFont: "inter",
  },
  adventure_discovery: {
    buttonStyle: "pill",
    cornerRadius: "md",
    cardStyle: "bordered",
    contentWidth: "normal",
    spacingDensity: "compact",
    headingFont: "inter",
    bodyFont: "workSans",
  },
};

const VALID_DIRECTIONS: WebsiteDesignDirection[] = ["premium_travel", "modern_travel", "adventure_discovery"];

/** The id of the visitor-selectable palette that holds the agency's own colours. */
export const BRAND_PALETTE_ID = "marka";

export function brandPalette(colors: { primary: string; secondary: string; accent: string }): DemoPalette {
  return { id: BRAND_PALETTE_ID, name: "Marka renkleri", ...colors };
}

export function parseDemoCustomization(raw: string | undefined, hasBrandPalette = false): DemoCustomization {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    const result: DemoCustomization = {};
    if (VALID_DIRECTIONS.includes(parsed.direction as WebsiteDesignDirection)) {
      result.direction = parsed.direction as WebsiteDesignDirection;
    }
    if (
      typeof parsed.palette === "string" &&
      (DEMO_PALETTES.some((palette) => palette.id === parsed.palette) || (hasBrandPalette && parsed.palette === BRAND_PALETTE_ID))
    ) {
      result.palette = parsed.palette;
    }
    if (parsed.radius === "sharp" || parsed.radius === "soft" || parsed.radius === "round") {
      result.radius = parsed.radius;
    }
    return result;
  } catch {
    return {};
  }
}

/** Applies the visitor's choices on top of the demo agency's base theme, the
 * same way the real Website Studio does: direction first (it carries fonts,
 * radius and spacing), then the explicit colour and corner overrides. */
export function applyDemoCustomization(base: WebsiteTheme, custom: DemoCustomization, brand: DemoPalette | null = null): WebsiteTheme {
  let theme: WebsiteTheme = { ...base };
  if (custom.direction) {
    theme = { ...theme, ...DIRECTION_PRESETS[custom.direction], designDirection: custom.direction };
  }
  const palette = custom.palette === BRAND_PALETTE_ID ? brand : DEMO_PALETTES.find((item) => item.id === custom.palette);
  if (palette) {
    theme = { ...theme, primaryColor: palette.primary, secondaryColor: palette.secondary, accentColor: palette.accent };
  }
  if (custom.radius === "sharp") theme = { ...theme, cornerRadius: "none", buttonStyle: "square" };
  if (custom.radius === "soft") theme = { ...theme, cornerRadius: "lg", buttonStyle: "rounded" };
  if (custom.radius === "round") theme = { ...theme, cornerRadius: "lg", buttonStyle: "pill" };
  return theme;
}
