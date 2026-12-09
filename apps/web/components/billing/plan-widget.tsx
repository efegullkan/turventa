"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Crown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "@/lib/billing-context";
import { PLAN_PATH, STATUS_LABELS } from "@/lib/billing";
import { UsageMeter } from "./usage-meter";

/** Always-visible plan card at the bottom of the sidebar: how long is left,
 * how full the plan is, and the way up. Main manager only (billing is null
 * for staff, so it simply isn't rendered for them). */
export function PlanWidget({ onNavigate }: { onNavigate?: () => void }) {
  const { billing } = useBilling();
  const pathname = usePathname();
  if (!billing?.currentPackage || !billing.subscription) return null;

  const { subscription, currentPackage, nextPackage, isTopPlan, usage } = billing;
  const lapsed = subscription.status === "expired" || subscription.status === "cancelled";
  const days = subscription.daysRemaining;
  const urgent = lapsed || (days !== null && days <= 7);
  const total = subscription.totalDays;
  const elapsed = total && days !== null ? Math.min(100, Math.max(0, Math.round(((total - days) / total) * 100))) : 0;
  const isTrial = subscription.status === "trial";

  return (
    <div className="px-3 pb-3">
      <div
        className={cn(
          "overflow-hidden rounded-xl border p-3.5",
          urgent
            ? "border-rose-200 bg-gradient-to-br from-rose-50 to-white"
            : isTopPlan
              ? "border-amber-200 bg-gradient-to-br from-amber-50 to-white"
              : "border-brand/25 bg-gradient-to-br from-brand/10 via-white to-white"
        )}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-dark">
            {isTopPlan ? <Crown className="h-4 w-4 shrink-0 text-amber-500" /> : <Sparkles className="h-4 w-4 shrink-0 text-brand" />}
            <span>{currentPackage.name}</span>
          </p>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
              urgent ? "bg-rose-100 text-rose-700" : isTrial ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
            )}
          >
            {STATUS_LABELS[subscription.status] ?? subscription.status}
          </span>
        </div>

        <div className="mt-3">
          <p className={cn("text-xs font-semibold", urgent ? "text-rose-700" : "text-dark")}>
            {lapsed ? "Aboneliğiniz sona erdi" : days === null ? "Süre bilgisi yok" : days === 0 ? "Bugün sona eriyor" : `${days} gün kaldı`}
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/80 ring-1 ring-inset ring-border/60">
            <div
              className={cn("h-full rounded-full transition-all duration-500", urgent ? "bg-rose-500" : isTrial ? "bg-amber-500" : "bg-brand")}
              style={{ width: `${lapsed ? 100 : elapsed}%` }}
            />
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <UsageMeter compact label="Tur" used={usage.tourCount} limit={currentPackage.maxTours} />
          <UsageMeter compact label="Kullanıcı" used={usage.userCount} limit={currentPackage.maxUsers} />
        </div>

        <Link
          href={PLAN_PATH}
          onClick={onNavigate}
          className={cn(
            "mt-3.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all",
            isTopPlan && !lapsed
              ? "border border-amber-200 bg-white text-amber-700 hover:bg-amber-50"
              : "bg-gradient-to-r from-brand to-[#7B5CFF] text-white shadow-lifted hover:brightness-110",
            pathname === PLAN_PATH && "ring-2 ring-brand/30"
          )}
        >
          {lapsed ? "Planı yenile" : nextPackage ? `${nextPackage.name} plana yüksel` : "Plan & Ödeme"}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
