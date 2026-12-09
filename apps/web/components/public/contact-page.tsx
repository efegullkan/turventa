import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone, Search } from "lucide-react";
import type { AgencyDTO, WebsiteTheme } from "@turventa/shared";
import { toWhatsAppDigits } from "@/lib/utils";
import { sectionSpacing } from "@/lib/website-theme";
import { Reveal } from "./motion";
import { SocialLinks } from "./social-links";

/** The full contact page: one-tap action cards, the agency's details, a map
 * of its address and a shortcut to booking lookup. Only details the agency
 * has actually filled in are shown. */
export function ContactPage({ agency, theme }: { agency: AgencyDTO; theme: WebsiteTheme }) {
  const waDigits = agency.phone ? toWhatsAppDigits(agency.phone) : null;
  const fullAddress = [agency.address, agency.city].filter(Boolean).join(", ");

  const actions = [
    agency.phone ? { icon: Phone, title: "Bizi arayın", text: agency.phone, href: `tel:${agency.phone}` } : null,
    waDigits
      ? {
          icon: MessageCircle,
          title: "WhatsApp'tan yazın",
          text: "Hızlı yanıt alın",
          href: `https://wa.me/${waDigits}?text=${encodeURIComponent(`Merhaba, ${agency.name} hakkında bilgi almak istiyorum.`)}`,
          external: true,
        }
      : null,
    agency.email ? { icon: Mail, title: "E-posta gönderin", text: agency.email, href: `mailto:${agency.email}` } : null,
    { icon: Search, title: "Rezervasyon sorgula", text: "Numaranızla durumu görün", href: `/agency/${agency.slug}/rezervasyon` },
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <section data-sharp className={sectionSpacing(theme)}>
      <div className="container">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((action, index) => {
            const Icon = action.icon;
            const external = "external" in action && action.external;
            return (
              <Reveal key={action.title} delay={index * 90} className="h-full">
                <Link
                  href={action.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noreferrer" : undefined}
                  className="group flex h-full items-center gap-4 border border-border bg-white p-5 shadow-subtle transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted"
                  style={{ borderRadius: "var(--radius-card)" }}
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                    style={{ backgroundColor: "var(--agency-primary)" }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold text-dark">{action.title}</span>
                    <span className="block truncate text-sm text-muted">{action.text}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <div
              className="relative h-full overflow-hidden p-8 text-white shadow-lifted sm:p-10"
              style={{ background: "linear-gradient(150deg, var(--agency-secondary), var(--agency-primary))", borderRadius: "var(--radius-card)" }}
            >
              <div aria-hidden className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
              <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-white/70">İletişim bilgileri</p>
              <h2 className="relative mt-3 text-2xl font-bold leading-tight sm:text-3xl" style={{ fontFamily: "var(--font-heading-active)" }}>
                {agency.name}
              </h2>
              <p className="relative mt-3 max-w-sm text-sm leading-relaxed text-white/80">
                Tur seçiminden rezervasyon detaylarına kadar her konuda ekibimize ulaşabilirsiniz.
              </p>

              <ul className="relative mt-8 space-y-5">
                {agency.address || agency.city ? (
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <MapPin className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-wider text-white/60">Adres</span>
                      <span className="block text-sm leading-relaxed">{fullAddress}</span>
                    </span>
                  </li>
                ) : null}
                {agency.phone ? (
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <Phone className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-wider text-white/60">Telefon</span>
                      <a href={`tel:${agency.phone}`} className="block text-sm hover:underline">
                        {agency.phone}
                      </a>
                    </span>
                  </li>
                ) : null}
                {agency.email ? (
                  <li className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                      <Mail className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-white/60">E-posta</span>
                      <a href={`mailto:${agency.email}`} className="block break-all text-sm hover:underline">
                        {agency.email}
                      </a>
                    </span>
                  </li>
                ) : null}
              </ul>

              <div className="relative mt-8">
                <SocialLinks agency={agency} light />
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div
              className="relative h-full min-h-[360px] overflow-hidden border border-border bg-surface shadow-card"
              style={{ borderRadius: "var(--radius-card)" }}
            >
              {fullAddress ? (
                <iframe
                  title={`${agency.name} konumu`}
                  src={`https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="absolute inset-0 h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-3 p-8 text-center text-muted">
                  <MapPin className="h-8 w-8" />
                  <p className="text-sm">Konum bilgisi henüz eklenmedi.</p>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
