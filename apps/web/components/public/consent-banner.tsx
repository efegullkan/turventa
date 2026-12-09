"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { CONSENT_OPEN_EVENT, getConsent, setConsent } from "@/lib/consent";

/** Asks once whether anonymous visit statistics may be counted. "Yalnızca
 * zorunlu" is as prominent as "Kabul et", and either choice is remembered. It
 * returns when the visitor clicks "Çerez tercihleri" in the footer. */
export function ConsentBanner({ agencySlug }: { agencySlug: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (getConsent() === null) setVisible(true);
    const reopen = () => setVisible(true);
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  if (!visible) return null;

  function choose(analytics: boolean) {
    setConsent(analytics);
    setVisible(false);
  }

  return (
    <div
      role="dialog"
      aria-label="Çerez tercihleri"
      data-print-hide
      className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl rounded-2xl border border-[#E4E7EC] bg-white p-4 text-[#101828] shadow-[0_20px_50px_-12px_rgba(16,24,40,0.3)] sm:bottom-5 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] sm:flex">
          <Cookie className="h-4 w-4 text-[#475467]" />
        </span>
        <div className="min-w-0 text-sm leading-6">
          <p className="font-semibold">Çerez tercihleriniz</p>
          <p className="mt-1 text-[#475467]">
            Bu site oturumunuz için gerekli kayıtları kullanır. İzin verirseniz ayrıca, hangi sayfaların ilgi gördüğünü anonim olarak
            saymak için tarayıcınızda rastgele bir ziyaret numarası saklarız. Reklam veya takip çerezi kullanmıyoruz.{" "}
            <Link href={`/agency/${agencySlug}/gizlilik`} className="font-medium text-[#101828] underline underline-offset-2">
              Aydınlatma metni
            </Link>{" "}
            ·{" "}
            <Link href="/cerez-politikasi" className="font-medium text-[#101828] underline underline-offset-2">
              Çerez politikası
            </Link>
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => choose(false)}
              className="rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-sm font-semibold text-[#344054] transition-colors hover:bg-[#F9FAFB]"
            >
              Yalnızca zorunlu
            </button>
            <button
              type="button"
              onClick={() => choose(true)}
              className="rounded-lg bg-[#101828] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Kabul et
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
