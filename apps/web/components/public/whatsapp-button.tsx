import type { AgencyDTO } from "@turventa/shared";
import { toWhatsAppDigits } from "@/lib/utils";

/** Floating quick-contact button — the single most recognisable "real travel
 * agency" affordance on Turkish tour sites. Links to WhatsApp when the agency's
 * phone looks like a valid Turkish number, otherwise falls back to a plain call. */
export function WhatsAppButton({ agency }: { agency: AgencyDTO }) {
  if (!agency.phone) return null;

  const waDigits = toWhatsAppDigits(agency.phone);
  const href = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Merhaba, ${agency.name} hakkında bilgi almak istiyorum.`)}`
    : `tel:${agency.phone}`;

  return (
    <a
      href={href}
      target={waDigits ? "_blank" : undefined}
      rel={waDigits ? "noreferrer" : undefined}
      aria-label={waDigits ? "WhatsApp üzerinden iletişime geç" : "Hemen ara"}
      data-print-hide
      className="fixed bottom-24 right-4 z-40 flex items-center gap-2.5 rounded-full p-2.5 text-sm sm:right-5 sm:py-3 sm:pl-3.5 sm:pr-5 font-semibold text-white shadow-[0_10px_24px_-8px_rgba(15,91,53,0.55)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(15,91,53,0.6)] active:translate-y-0 active:scale-[0.98] lg:bottom-5"
      style={{ background: "linear-gradient(135deg, #34c979, #1f9d5c)" }}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
        <svg viewBox="0 0 32 32" aria-hidden className="h-4 w-4 fill-current">
        <path d="M16.01 3C9.38 3 4 8.38 4 15.01c0 2.23.61 4.39 1.76 6.29L4 29l7.89-1.73a12.1 12.1 0 0 0 4.12.73h.01c6.63 0 12.01-5.38 12.01-12.01C28.03 8.38 22.65 3 16.01 3Zm0 21.9h-.01a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.72.82.82-3.63-.24-.37a9.87 9.87 0 0 1-1.52-5.1C5.93 9.6 10.52 5 16.02 5c2.65 0 5.14 1.03 7.02 2.91a9.86 9.86 0 0 1 2.91 7.02c0 5.5-4.6 10.1-10.04 10.1Zm5.5-7.55c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.5-.17-.01-.37-.01-.57-.01-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
        </svg>
      </span>
      <span className="hidden whitespace-nowrap sm:inline">Bize Ulaşın</span>
    </a>
  );
}
