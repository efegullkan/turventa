import Link from "next/link";
import { ArrowRight, LayoutDashboard, Sparkles } from "lucide-react";
import { DASHBOARD_DEMO_PATH } from "@/lib/marketing-config";

/** Thin strip above the whole storefront on the built-in showcase site. */
export function DemoRibbon({ agencyName }: { agencyName?: string }) {
  return (
    <div data-print-hide className="relative z-50 bg-gradient-to-r from-[#0B1F4D] via-[#1D3FBF] to-[#4F6BFF] text-white">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-center text-[13px]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          {agencyName ? `${agencyName} için hazırlanmış örnek site` : "Örnek Acente Sitesi"}
        </span>
        <span className="hidden text-white/80 sm:inline">
          {agencyName
            ? "Turventa ile oluşturulan gerçek bir acente sitesinin tüm özellikleri — temayı değiştirin, turları gezin, rezervasyon formunu deneyin."
            : "Turventa ile oluşturulan gerçek bir acente sitesinin tüm özellikleri — temayı değiştirin, turları gezin, rezervasyon formunu deneyin."}
        </span>
        <Link
          href={DASHBOARD_DEMO_PATH}
          target="_blank"
          className="inline-flex items-center gap-1 rounded-full border border-white/40 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/15"
        >
          <LayoutDashboard className="h-3 w-3" />
          Yönetim panelini gör
        </Link>
        <Link
          href="/register"
          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0B1F4D] transition-transform hover:scale-105"
        >
          Kendi sitenizi oluşturun
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
