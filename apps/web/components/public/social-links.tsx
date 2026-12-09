import { Facebook, Globe, Instagram } from "lucide-react";
import type { AgencyDTO } from "@turventa/shared";
import { cn } from "@/lib/utils";

interface SocialLinksProps {
  agency: AgencyDTO;
  className?: string;
  light?: boolean;
}

export function SocialLinks({ agency, className, light = false }: SocialLinksProps) {
  const links = [
    agency.instagramUrl ? { href: agency.instagramUrl, icon: Instagram, label: "Instagram" } : null,
    agency.facebookUrl ? { href: agency.facebookUrl, icon: Facebook, label: "Facebook" } : null,
    agency.websiteUrl ? { href: agency.websiteUrl, icon: Globe, label: "Web sitesi" } : null,
  ].filter((link): link is { href: string; icon: typeof Instagram; label: string } => link !== null);

  if (links.length === 0) return null;

  return (
    <div className={cn("flex gap-3", className)}>
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            aria-label={link.label}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              light
                ? "border-white/20 text-white/80 hover:border-white/40 hover:text-white"
                : "border-border text-muted hover:text-dark"
            )}
          >
            <Icon className="h-4 w-4" />
          </a>
        );
      })}
    </div>
  );
}
