import type {
  WebsiteBodyFont,
  WebsiteButtonStyle,
  WebsiteCardStyle,
  WebsiteContentWidth,
  WebsiteCornerRadius,
  WebsiteDesignDirection,
  WebsiteHeadingFont,
  WebsiteSpacingDensity,
  WebsiteTheme,
} from "@turventa/shared";
import { AppError } from "./app-error";

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

const DESIGN_DIRECTIONS: WebsiteDesignDirection[] = ["premium_travel", "modern_travel", "adventure_discovery"];
const BUTTON_STYLES: WebsiteButtonStyle[] = ["rounded", "pill", "square"];
const CORNER_RADII: WebsiteCornerRadius[] = ["none", "sm", "md", "lg", "full"];
const CARD_STYLES: WebsiteCardStyle[] = ["flat", "bordered", "shadow"];
const CONTENT_WIDTHS: WebsiteContentWidth[] = ["narrow", "normal", "wide"];
const SPACING_DENSITIES: WebsiteSpacingDensity[] = ["compact", "comfortable", "spacious"];
const HEADING_FONTS: WebsiteHeadingFont[] = ["fraunces", "playfair", "inter"];
const BODY_FONTS: WebsiteBodyFont[] = ["inter", "workSans"];

/** The theme every agency effectively has until they touch the Website
 * Studio — matches TURVENTA's own current public-site look exactly, so
 * publishing nothing is indistinguishable from the site that already
 * existed before this feature shipped. */
export const DEFAULT_THEME: WebsiteTheme = {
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

const DESIGN_DIRECTION_PRESETS: Record<WebsiteDesignDirection, Partial<WebsiteTheme>> = {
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

/** Applies a design direction's preset values on top of the current theme —
 * used when an agency switches direction in the Studio so every related
 * visual token updates together, not just a label. Explicit per-field
 * overrides already saved on the theme are preserved. */
export function applyDesignDirectionPreset(theme: WebsiteTheme, direction: WebsiteDesignDirection): WebsiteTheme {
  return { ...theme, ...DESIGN_DIRECTION_PRESETS[direction], designDirection: direction };
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_PATTERN.test(value);
}

function isUploadedImageUrl(value: unknown): value is string {
  if (value === null) return true;
  return typeof value === "string" && (value.startsWith("/uploads/") || value.includes("/uploads/"));
}

/** Validates a full theme object coming from the client, field by field —
 * never trusts enum-shaped string fields without checking them against the
 * known set, and never accepts an arbitrary "image" URL that isn't one of
 * our own uploaded files. Throws a 422 AppError naming the first problem
 * found. Returns a clean, fully-typed WebsiteTheme on success. */
export function validateTheme(input: unknown): WebsiteTheme {
  if (!input || typeof input !== "object") {
    throw new AppError("Geçersiz tema verisi.", 422);
  }
  const raw = input as Record<string, unknown>;

  if (!DESIGN_DIRECTIONS.includes(raw.designDirection as WebsiteDesignDirection)) {
    throw new AppError("Geçersiz tasarım yönü.", 422);
  }
  for (const field of ["primaryColor", "secondaryColor", "accentColor", "backgroundColor", "headingTextColor", "bodyTextColor"] as const) {
    if (!isHexColor(raw[field])) {
      throw new AppError(`Geçersiz renk değeri: ${field}.`, 422);
    }
  }
  if (!isUploadedImageUrl(raw.logoUrl)) throw new AppError("Geçersiz logo görseli.", 422);
  if (!isUploadedImageUrl(raw.logoDarkUrl)) throw new AppError("Geçersiz alternatif logo görseli.", 422);
  if (!isUploadedImageUrl(raw.faviconUrl)) throw new AppError("Geçersiz favicon görseli.", 422);
  if (!BUTTON_STYLES.includes(raw.buttonStyle as WebsiteButtonStyle)) {
    throw new AppError("Geçersiz buton stili.", 422);
  }
  if (!CORNER_RADII.includes(raw.cornerRadius as WebsiteCornerRadius)) {
    throw new AppError("Geçersiz köşe yuvarlaklığı.", 422);
  }
  if (!CARD_STYLES.includes(raw.cardStyle as WebsiteCardStyle)) {
    throw new AppError("Geçersiz kart görünümü.", 422);
  }
  if (!CONTENT_WIDTHS.includes(raw.contentWidth as WebsiteContentWidth)) {
    throw new AppError("Geçersiz içerik genişliği.", 422);
  }
  if (!SPACING_DENSITIES.includes(raw.spacingDensity as WebsiteSpacingDensity)) {
    throw new AppError("Geçersiz boşluk yoğunluğu.", 422);
  }
  if (!HEADING_FONTS.includes(raw.headingFont as WebsiteHeadingFont)) {
    throw new AppError("Geçersiz başlık fontu.", 422);
  }
  if (!BODY_FONTS.includes(raw.bodyFont as WebsiteBodyFont)) {
    throw new AppError("Geçersiz gövde fontu.", 422);
  }

  return {
    designDirection: raw.designDirection as WebsiteDesignDirection,
    logoUrl: (raw.logoUrl as string | null) ?? null,
    logoDarkUrl: (raw.logoDarkUrl as string | null) ?? null,
    faviconUrl: (raw.faviconUrl as string | null) ?? null,
    primaryColor: raw.primaryColor as string,
    secondaryColor: raw.secondaryColor as string,
    accentColor: raw.accentColor as string,
    backgroundColor: raw.backgroundColor as string,
    headingTextColor: raw.headingTextColor as string,
    bodyTextColor: raw.bodyTextColor as string,
    buttonStyle: raw.buttonStyle as WebsiteButtonStyle,
    cornerRadius: raw.cornerRadius as WebsiteCornerRadius,
    cardStyle: raw.cardStyle as WebsiteCardStyle,
    contentWidth: raw.contentWidth as WebsiteContentWidth,
    spacingDensity: raw.spacingDensity as WebsiteSpacingDensity,
    headingFont: raw.headingFont as WebsiteHeadingFont,
    bodyFont: raw.bodyFont as WebsiteBodyFont,
  };
}
