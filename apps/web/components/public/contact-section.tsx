import { Compass, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { AgencyDTO, ContactSectionConfig, WebsiteTheme } from "@turventa/shared";
import { toWhatsAppDigits } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { DotGridPattern } from "./decorative";
import { SocialLinks } from "./social-links";

interface ContactSectionProps {
  agency: AgencyDTO;
  config?: ContactSectionConfig;
  theme?: WebsiteTheme;
}

export function ContactSection({ agency, config, theme }: ContactSectionProps) {
  const items = [
    agency.phone ? { icon: Phone, label: "Telefon", value: agency.phone, href: `tel:${agency.phone}` } : null,
    agency.email ? { icon: Mail, label: "E-posta", value: agency.email, href: `mailto:${agency.email}` } : null,
    agency.address ? { icon: MapPin, label: "Adres", value: agency.address, href: undefined } : null,
  ].filter(
    (item): item is { icon: typeof Phone; label: string; value: string; href?: string } => item !== null
  );

  const waDigits = agency.phone ? toWhatsAppDigits(agency.phone) : null;

  return (
    <section data-sharp className={theme ? sectionSpacing(theme) : "py-16 sm:py-20"}>
      <div className="container">
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border shadow-card lg:grid-cols-5">
          <div
            className="relative flex flex-col justify-between overflow-hidden p-8 text-white sm:p-10 lg:col-span-2"
            style={{ background: "linear-gradient(145deg, var(--agency-secondary), var(--agency-primary))" }}
          >
            <DotGridPattern id="contact-dots" className="text-white/[0.08]" />
            <div className="relative">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15">
                <Compass className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {config?.heading || "Size yardımcı olmaktan mutluluk duyarız"}
              </h2>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/80">
                Tur seçiminden rezervasyon detaylarına kadar her konuda {agency.name} ekibine
                ulaşabilirsiniz.
              </p>
            </div>
            <div className="relative mt-10">
              <SocialLinks agency={agency} light />
            </div>
          </div>

          <div className="space-y-4 bg-white p-8 sm:p-10 lg:col-span-3">
            {items.length === 0 ? (
              <p className="text-sm text-muted">İletişim bilgileri yakında eklenecektir.</p>
            ) : (
              items.map((item) => {
                const Icon = item.icon;
                const content = (
                  <div className="flex items-center gap-4 rounded-xl border border-border p-4 transition-colors hover:border-[var(--agency-primary)]/40">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)",
                        color: "var(--agency-primary)",
                      }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-xs text-muted">{item.label}</p>
                      <p className="text-sm font-medium text-dark">{item.value}</p>
                    </div>
                  </div>
                );
                return item.href ? (
                  <a key={item.label} href={item.href} className="block">
                    {content}
                  </a>
                ) : (
                  <div key={item.label}>{content}</div>
                );
              })
            )}

            {waDigits ? (
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 rounded-xl border border-[#25D366]/30 bg-[#25D366]/5 p-4 transition-colors hover:border-[#25D366]/60"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
                  <MessageCircle className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-xs text-muted">WhatsApp</p>
                  <p className="text-sm font-medium text-dark">Hızlıca yazın, hemen dönelim</p>
                </div>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
