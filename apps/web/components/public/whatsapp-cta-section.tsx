import { MessageCircle } from "lucide-react";
import type { AgencyDTO, WebsiteTheme, WhatsappCtaSectionConfig } from "@turventa/shared";
import { toWhatsAppDigits } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";

interface WhatsappCtaSectionProps {
  agency: AgencyDTO;
  config: WhatsappCtaSectionConfig;
  theme: WebsiteTheme;
}

/** An inline, in-page WhatsApp call-to-action — distinct from the
 * always-present floating WhatsAppButton (components/public/whatsapp-button.tsx),
 * which stays regardless of whether this section is added to the page. */
export function WhatsappCtaSection({ agency, config, theme }: WhatsappCtaSectionProps) {
  if (!agency.phone) return null;
  const waDigits = toWhatsAppDigits(agency.phone);
  const href = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Merhaba, ${agency.name} hakkında bilgi almak istiyorum.`)}`
    : `tel:${agency.phone}`;

  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container">
        <div
          className="flex flex-col items-center gap-5 bg-[#25D366] px-6 py-12 text-center text-white sm:px-16"
          style={{ borderRadius: "var(--radius-card)" }}
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
            <MessageCircle className="h-7 w-7" />
          </span>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-heading-active)" }}>
            {config.heading || "Hemen Yazın"}
          </h2>
          <p className="max-w-md text-sm text-white/90 sm:text-base">
            {config.description || "Sorularınız için WhatsApp üzerinden bize ulaşın."}
          </p>
          <a
            href={href}
            target={waDigits ? "_blank" : undefined}
            rel={waDigits ? "noreferrer" : undefined}
            className="inline-flex items-center gap-2 bg-white px-6 py-3 text-sm font-semibold text-[#128C4A] transition-transform hover:scale-[1.02]"
            style={{ borderRadius: "var(--radius-button)" }}
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp&apos;tan Yaz
          </a>
        </div>
      </div>
    </section>
  );
}
