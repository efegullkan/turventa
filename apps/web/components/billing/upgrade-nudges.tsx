"use client";

import Link from "next/link";
import { ArrowRight, Check, Lock, Rocket, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilling } from "@/lib/billing-context";
import { usePlanFeatures, type GatedFeature } from "@/lib/plan-access";
import { limitFor, limitNoun, meterTone, PLAN_PATH, upgradeGains, usagePercent, usedFor, type LimitKind } from "@/lib/billing";
import { UsageMeter } from "./usage-meter";

/** Shows how full a plan limit is on the page where it's consumed (tours,
 * team). Quiet while there's plenty of room; turns into a clear upgrade
 * prompt from 70% on, and a blocker explanation at 100%. */
const KIND_LABELS: Record<LimitKind, string> = { tours: "Tur", users: "Kullanıcı", campaigns: "Kampanya", blog: "Blog yazısı" };

export function LimitNudge({ kind }: { kind: LimitKind }) {
  const { billing } = useBilling();
  if (!billing?.currentPackage) return null;

  const pkg = billing.currentPackage;
  const limit = limitFor(pkg, kind);
  const used = usedFor(billing, kind);
  const percent = usagePercent(used, limit);
  if (limit === null || percent === null || percent < 70) return null;

  const tone = meterTone(percent);
  const noun = limitNoun(kind);
  const next = billing.nextPackage;
  const nextLimit = next ? limitFor(next, kind) : undefined;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
        tone === "full" ? "border-rose-200 bg-rose-50/70" : "border-amber-200 bg-amber-50/70"
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-dark">
          {tone === "full"
            ? `${pkg.name} planınızdaki ${noun} sınırına ulaştınız.`
            : `${pkg.name} planınızdaki ${noun} sınırının %${percent}'ini kullandınız.`}
        </p>
        <UsageMeter className="mt-2 max-w-sm" label={KIND_LABELS[kind]} used={used} limit={limit} />
        {next ? (
          <p className="mt-2 text-xs text-muted">
            {next.name} planda {nextLimit === null ? `sınırsız ${noun}` : `${nextLimit} ${noun}`} kullanabilirsiniz.
          </p>
        ) : null}
      </div>
      {next ? (
        <Link
          href={PLAN_PATH}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-brand to-[#7B5CFF] px-4 text-sm font-bold text-white shadow-lifted transition-all hover:brightness-110"
        >
          <Rocket className="h-4 w-4" />
          Planı yükselt
        </Link>
      ) : null}
    </div>
  );
}

/** Dashboard-home showcase of what the next plan adds — shown to the main
 * manager on every plan that has a higher one. */
export function PlanSpotlight() {
  const { billing } = useBilling();
  if (!billing?.currentPackage || !billing.nextPackage) return null;

  const { currentPackage, nextPackage } = billing;
  const gains = upgradeGains(currentPackage, nextPackage);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1F4D] via-[#1D3FBF] to-[#6A4DFF] p-6 text-white shadow-lifted sm:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex flex-col gap-5">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {currentPackage.name} planındasınız
          </p>
          <h2 className="mt-3 text-xl font-bold sm:text-2xl">{nextPackage.name} plana geçin, acentenizi büyütün</h2>
          <p className="mt-1.5 text-sm text-white/75">
            {nextPackage.description ?? "Daha yüksek limitler ve ek özelliklerle işinizi bir üst seviyeye taşıyın."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          {gains.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {gains.slice(0, 4).map((gain) => (
                <li key={gain.label} className="inline-flex items-center gap-2 rounded-lg bg-white/12 px-3 py-2 text-sm backdrop-blur">
                  <Check className="h-4 w-4 shrink-0 text-emerald-300" />
                  <span className="text-white/80">{gain.label}</span>
                  <span className="whitespace-nowrap font-bold">
                    <span className="font-medium text-white/50 line-through decoration-white/30">{gain.from}</span> → {gain.to}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <Link
            href={PLAN_PATH}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-[#0B1F4D] shadow-lifted transition-transform hover:scale-[1.03]"
          >
            Planları incele
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Replaces a feature the current plan doesn't include: says what it is,
 * which plan opens it, and (for the main manager) how to get there. */
export function LockedFeature({
  title,
  description,
  bullets,
  feature,
}: {
  title: string;
  description: string;
  bullets?: string[];
  feature?: GatedFeature;
}) {
  const { billing } = useBilling();
  const { unlockingPlan, canUpgrade } = usePlanFeatures();
  const planName = (feature ? unlockingPlan(feature) : null) ?? billing?.nextPackage?.name ?? null;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-dashed border-brand/30 bg-gradient-to-b from-brand/5 to-white p-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Lock className="h-6 w-6" />
      </span>
      {planName ? (
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
          <Sparkles className="h-3.5 w-3.5" />
          {planName} planıyla açılır
        </span>
      ) : null}
      <h2 className="mt-3 text-lg font-bold text-dark">{title}</h2>
      <p className="mt-1.5 text-sm text-muted">{description}</p>
      {bullets && bullets.length > 0 ? (
        <ul className="mt-5 w-full space-y-2 text-left">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2.5 text-sm text-dark">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              {bullet}
            </li>
          ))}
        </ul>
      ) : null}
      {canUpgrade ? (
        <Link
          href={PLAN_PATH}
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand to-[#7B5CFF] px-6 text-sm font-bold text-white shadow-lifted transition-all hover:brightness-110"
        >
          <Rocket className="h-4 w-4" />
          {planName ? `${planName} plana yüksel` : "Planları incele"}
        </Link>
      ) : (
        <p className="mt-6 text-sm text-muted">Bu özelliği açmak için acente yöneticinizin planı yükseltmesi gerekir.</p>
      )}
    </div>
  );
}
