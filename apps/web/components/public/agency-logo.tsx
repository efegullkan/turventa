import type { AgencyDTO } from "@turventa/shared";
import { cn } from "@/lib/utils";

interface AgencyLogoProps {
  agency: AgencyDTO;
  /** Logo URL from the Website Studio theme — takes priority over the
   * agency's legacy `logoUrl` (set during onboarding, before Website Studio
   * existed) so a logo change in the Tasarım page actually takes effect. */
  logoUrl?: string | null;
  className?: string;
  light?: boolean;
}

/** Renders the agency's uploaded logo, or a clean initial-based wordmark fallback. */
export function AgencyLogo({ agency, logoUrl, className, light = false }: AgencyLogoProps) {
  const resolvedLogoUrl = logoUrl ?? agency.logoUrl;

  if (resolvedLogoUrl) {
    // An uploaded logo's own colors are unknown — on a transparent dark
    // hero header a plain image could disappear, so instead of boxing it
    // in a background pill (which clips/covers part of the mark) a soft
    // drop-shadow keeps it readable on any background while the logo
    // itself stays untouched.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolvedLogoUrl}
        alt={agency.name}
        className={cn("h-12 w-auto max-w-[220px] object-contain sm:h-16 sm:max-w-[280px]", className)}
        style={light ? { filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.45)) drop-shadow(0 1px 8px rgba(0,0,0,0.25))" } : undefined}
      />
    );
  }

  const initial = agency.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span className={cn("flex items-center gap-3", className)}>
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg font-semibold text-white"
        style={{ backgroundColor: "var(--agency-primary)" }}
      >
        {initial}
      </span>
      <span
        className={cn(
          "truncate font-display text-xl font-semibold tracking-tight sm:text-2xl",
          light ? "text-white" : "text-dark"
        )}
      >
        {agency.name}
      </span>
    </span>
  );
}
