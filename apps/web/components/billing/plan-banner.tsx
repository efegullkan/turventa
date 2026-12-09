"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, ArrowRight, Clock, Rocket, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "@/lib/billing-context";
import { limitPressure, PLAN_PATH, upgradeGains } from "@/lib/billing";

type Tone = "danger" | "warning" | "promo";

interface BannerContent {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  detail: string;
  cta: string;
}

const TONES: Record<Tone, { box: string; icon: string; cta: string }> = {
  danger: {
    box: "border-rose-200 bg-gradient-to-r from-rose-50 via-white to-rose-50",
    icon: "bg-rose-100 text-rose-600",
    cta: "bg-rose-600 text-white hover:bg-rose-700",
  },
  warning: {
    box: "border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50",
    icon: "bg-amber-100 text-amber-600",
    cta: "bg-amber-500 text-white hover:bg-amber-600",
  },
  promo: {
    box: "border-brand/20 bg-gradient-to-r from-brand/10 via-white to-[#7B5CFF]/10",
    icon: "bg-brand/15 text-brand",
    cta: "bg-gradient-to-r from-brand to-[#7B5CFF] text-white hover:brightness-110",
  },
};

/** The strip at the top of every dashboard page. It deliberately never goes
 * away for agencies on a plan with a higher tier above it: what changes is
 * the message — a countdown while on trial, a warning near the end of a
 * period or a limit, and otherwise a reminder of what the next plan adds. */
export function PlanBanner() {
  const { billing } = useBilling();
  const pathname = usePathname();
  if (!billing?.subscription || !billing.currentPackage || pathname === PLAN_PATH) return null;

  const { subscription, currentPackage, nextPackage } = billing;
  const days = subscription.daysRemaining;
  // Those pages show the same limit inline, right where it bites.
  const showsLimitInline = ["/dashboard/tours", "/dashboard/ekip", "/dashboard/campaigns", "/dashboard/blog"].some((prefix) =>
    pathname.startsWith(prefix)
  );
  const pressure = showsLimitInline ? null : limitPressure(billing);
  const gains = nextPackage ? upgradeGains(currentPackage, nextPackage) : [];

  let content: BannerContent | null = null;

  if (subscription.status === "expired" || subscription.status === "cancelled") {
    return null; // the read-only banner already says everything that matters
  }
  if (subscription.status === "trial") {
    const urgent = days !== null && days <= 7;
    content = {
      tone: urgent ? "danger" : "warning",
      icon: Clock,
      title:
        days === null
          ? "Ücretsiz denemedesiniz"
          : days === 0
            ? "Ücretsiz denemeniz bugün bitiyor"
            : `Ücretsiz denemenizin bitmesine ${days} gün kaldı`,
      detail: "Kesintisiz devam etmek için size uygun planı seçin.",
      cta: "Plan seç",
    };
  } else if (days !== null && days <= 7) {
    content = {
      tone: "warning",
      icon: Clock,
      title: days === 0 ? "Aboneliğiniz bugün sona eriyor" : `Aboneliğinizin bitmesine ${days} gün kaldı`,
      detail: "Hizmetin kesilmemesi için yenileme ve ödeme bilgilerinizi kontrol edin.",
      cta: "Ödeme & plan",
    };
  } else if (pressure && nextPackage) {
    content = {
      tone: pressure.percent >= 100 ? "danger" : "warning",
      icon: AlertTriangle,
      title:
        pressure.percent >= 100
          ? `${pressure.noun[0].toLocaleUpperCase("tr")}${pressure.noun.slice(1)} sınırına ulaştınız (${pressure.used}/${pressure.limit})`
          : `${pressure.noun[0].toLocaleUpperCase("tr")}${pressure.noun.slice(1)} sınırınıza yaklaşıyorsunuz (${pressure.used}/${pressure.limit})`,
      detail: `${nextPackage.name} plana geçerek büyümeye devam edin.`,
      cta: "Planı yükselt",
    };
  } else if (nextPackage) {
    const highlights = gains.slice(0, 3).map((gain) => `${gain.label}: ${gain.to}`);
    content = {
      tone: "promo",
      icon: Rocket,
      title: `${nextPackage.name} plana geçin`,
      detail: highlights.length > 0 ? highlights.join(" · ") : "Daha yüksek limitler ve ek özellikler.",
      cta: "Planları gör",
    };
  }

  // The dashboard home already carries the full "next plan" showcase, so the
  // plain promo strip would just repeat it right above. Warnings still show.
  if (!content || (content.tone === "promo" && pathname === "/dashboard")) return null;
  const tone = TONES[content.tone];
  const Icon = content.icon;

  return (
    <Link
      href={PLAN_PATH}
      data-print-hide
      className={cn(
        "group mb-5 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-subtle transition-shadow hover:shadow-card",
        tone.box
      )}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", tone.icon)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-dark">{content.title}</span>
        <span className="block truncate text-xs text-muted">{content.detail}</span>
      </span>
      <span className={cn("hidden shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold shadow-subtle transition-all sm:inline-flex", tone.cta)}>
        {content.tone === "promo" ? <Sparkles className="h-3.5 w-3.5" /> : null}
        {content.cta}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted sm:hidden" />
    </Link>
  );
}
