"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Info, Sparkles, X } from "lucide-react";
import { DEMO_WRITE_EVENT, exitDashboardDemo, isDashboardDemo } from "@/lib/dashboard-demo/state";

/** Shown only while the dashboard runs in demo mode: says so plainly, offers the
 * way out, and explains (once per click) why nothing was saved. */
export function DemoDashboardBanner() {
  const router = useRouter();
  const [active, setActive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setActive(isDashboardDemo());
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function onWrite(event: Event) {
      const detail = (event as CustomEvent<string | undefined>).detail;
      setToast(detail ?? "Demo modunda değişiklikler kaydedilmez. Kendi hesabınızda her şey kalıcı olur.");
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 3200);
    }
    window.addEventListener(DEMO_WRITE_EVENT, onWrite);
    return () => {
      window.removeEventListener(DEMO_WRITE_EVENT, onWrite);
      clearTimeout(timer);
    };
  }, []);

  if (!active) return null;

  return (
    <>
      <div className="bg-gradient-to-r from-[#0B1F4D] via-[#1D3FBF] to-[#4F6BFF] text-white">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-4 py-2 text-[13px]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Yönetim Paneli Demosu
          </span>
          <span className="hidden text-white/80 md:inline">Örnek bir acentenin verileriyle tüm özellikleri gezin. Butonlar çalışır, ancak hiçbir değişiklik kaydedilmez.</span>
          <Link href="/fotograf-kaynaklari" target="_blank" className="hidden text-xs text-white/70 underline-offset-2 hover:text-white hover:underline sm:inline">
            Fotoğraf kaynakları
          </Link>
          <Link href="/register" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0B1F4D] transition-transform hover:scale-105">
            Ücretsiz başlayın
            <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => {
              exitDashboardDemo();
              router.push("/");
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-white/80 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Demodan çık
          </button>
        </div>
      </div>

      {toast ? (
        <div role="status" className="anim-pop-in fixed bottom-6 left-1/2 z-[80] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-xl bg-dark px-4 py-3 text-sm font-medium text-white shadow-lifted-lg">
          <Info className="h-4 w-4 shrink-0 text-amber-300" />
          {toast}
        </div>
      ) : null}
    </>
  );
}
