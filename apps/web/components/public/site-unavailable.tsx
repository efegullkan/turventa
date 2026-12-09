import Link from "next/link";
import { Compass, Instagram, Mail, MapPin, Phone } from "lucide-react";
import type { AgencyDTO } from "@turventa/shared";

/** What visitors see in place of an agency's site while it is switched off.
 * Deliberately says nothing about why — a lapsed subscription is the
 * agency's business, not its customers' — and offers the one useful thing:
 * a way to reach the agency directly. Uses the agency's own brand colour but
 * none of the site's theme machinery, so it can never break with the site. */
export function SiteUnavailable({ agency }: { agency: AgencyDTO }) {
  const accent = /^#[0-9a-f]{6}$/i.test(agency.primaryColor ?? "") ? (agency.primaryColor as string) : "#4F6BFF";
  const contacts = [
    agency.phone ? { icon: Phone, label: agency.phone, href: `tel:${agency.phone.replace(/\s+/g, "")}` } : null,
    agency.email ? { icon: Mail, label: agency.email, href: `mailto:${agency.email}` } : null,
    agency.instagramUrl ? { icon: Instagram, label: "Instagram", href: agency.instagramUrl } : null,
  ].filter((item): item is { icon: typeof Phone; label: string; href: string } => item !== null);
  const place = [agency.address, agency.city].filter(Boolean).join(", ");

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F6F7FB] px-4 py-16 text-[#101828]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[720px] -translate-x-1/2 rounded-full opacity-[0.14] blur-3xl"
        style={{ background: accent }}
      />

      <div className="relative w-full max-w-xl rounded-3xl border border-[#E4E7EC] bg-white p-8 text-center shadow-[0_24px_60px_-20px_rgba(16,24,40,0.18)] sm:p-12">
        <div className="mx-auto flex items-center justify-center gap-3">
          {agency.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agency.logoUrl} alt={agency.name} className="h-12 w-auto max-w-[160px] object-contain" />
          ) : (
            <span
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-bold text-white"
              style={{ background: accent }}
            >
              {agency.name.charAt(0).toLocaleUpperCase("tr")}
            </span>
          )}
        </div>
        <p className="mt-3 text-sm font-semibold tracking-wide text-[#475467]">{agency.name}</p>

        <span
          className="mx-auto mt-8 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ background: `${accent}1A`, color: accent }}
        >
          <Compass className="h-7 w-7" />
        </span>

        <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">Sitemiz şu anda ziyarete kapalı</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#475467]">
          {agency.name} web sitesi kısa bir süreliğine yayında değil. Tur bilgileri, fiyatlar ve rezervasyon için bizimle doğrudan
          iletişime geçebilirsiniz; size memnuniyetle yardımcı oluruz.
        </p>

        {contacts.length > 0 ? (
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap">
            {contacts.map(({ icon: Icon, label, href }, index) => (
              <a
                key={href}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                className={
                  index === 0
                    ? "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                    : "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4E7EC] bg-white px-5 py-3 text-sm font-semibold text-[#101828] transition-colors hover:bg-[#F8FAFC]"
                }
                style={index === 0 ? { background: accent } : undefined}
              >
                <Icon className="h-4 w-4" />
                {label}
              </a>
            ))}
          </div>
        ) : null}

        {place ? (
          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-[#667085]">
            <MapPin className="h-3.5 w-3.5" />
            {place}
          </p>
        ) : null}
      </div>

      <p className="relative mt-8 text-xs text-[#98A2B3]">
        <Link href="/" className="transition-colors hover:text-[#475467]">
          Turventa
        </Link>{" "}
        ile hazırlanmıştır
      </p>
    </main>
  );
}
