"use client";

import { TRIAL_DAYS } from "@turventa/shared";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Crown,
  Gift,
  Infinity as InfinityIcon,
  Minus,
  Sparkles,
  Users,
  Map,
} from "lucide-react";
import type { PackageDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatStorageMb } from "@/lib/utils";
import { Reveal } from "./reveal";
import { useAnimatedNumber } from "./use-motion";

type Cycle = "monthly" | "yearly";

const INCLUDED_EVERYWHERE = [
  "Markalı web sitesi (Modern tasarım yönü)",
  "Online rezervasyon talepleri",
  "Müşteri takibi (CRM)",
  "Ekip yetkilendirme",
];

function monthsFreeOnYearly(pkg: PackageDTO): number {
  if (pkg.monthlyPrice <= 0) return 0;
  const yearlyEquivalent = pkg.monthlyPrice * 12;
  if (pkg.yearlyPrice >= yearlyEquivalent) return 0;
  return Math.round((yearlyEquivalent - pkg.yearlyPrice) / pkg.monthlyPrice);
}

function fits(pkg: PackageDTO, tours: number, users: number): boolean {
  return (pkg.maxTours === null || pkg.maxTours >= tours) && (pkg.maxUsers === null || pkg.maxUsers >= users);
}

function limitLabel(value: number | null): string {
  return value === null ? "Sınırsız" : String(value);
}

export function PricingPlans({ packages }: { packages: PackageDTO[] }) {
  const sorted = useMemo(() => [...packages].sort((a, b) => a.monthlyPrice - b.monthlyPrice), [packages]);
  const popularIndex = sorted.length > 1 ? Math.floor((sorted.length - 1) / 2) : 0;

  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [tours, setTours] = useState(8);
  const [users, setUsers] = useState(2);
  const [guided, setGuided] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(sorted[popularIndex]?.id ?? null);

  if (sorted.length === 0) {
    return (
      <div className="container">
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-subtle">
          <p className="text-sm text-muted">
            Paketlerimiz şu anda güncelleniyor. Güncel fiyatlandırma için kayıt olup planları panelden görebilirsiniz.
          </p>
          <Link href="/register" className="mt-5 inline-block">
            <Button>Ücretsiz Başla</Button>
          </Link>
        </div>
      </div>
    );
  }

  const trialPackageId = sorted[0].id;
  const recommended = sorted.find((pkg) => fits(pkg, tours, users)) ?? sorted[sorted.length - 1];
  const selected = sorted.find((pkg) => pkg.id === selectedId) ?? sorted[popularIndex];
  const typicalFreeMonths = sorted.map(monthsFreeOnYearly).find((months) => months > 0) ?? 0;

  function updateNeeds(nextTours: number, nextUsers: number) {
    setTours(nextTours);
    setUsers(nextUsers);
    setGuided(true);
    const match = sorted.find((pkg) => fits(pkg, nextTours, nextUsers)) ?? sorted[sorted.length - 1];
    setSelectedId(match.id);
  }

  return (
    <div className="container">
      {/* billing cycle */}
      <Reveal>
        <div className="flex justify-center">
          <div className="relative inline-flex rounded-full border border-border bg-white p-1 shadow-card">
            <span
              aria-hidden
              className="absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-navy shadow-lifted transition-all duration-500 ease-out"
              style={{ left: cycle === "monthly" ? "4px" : "calc(50%)" }}
            />
            {(
              [
                ["monthly", "Aylık"],
                ["yearly", "Yıllık"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setCycle(value)}
                aria-pressed={cycle === value}
                className={cn(
                  "relative z-10 flex min-w-[130px] items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-colors duration-300",
                  cycle === value ? "text-white" : "text-muted hover:text-dark"
                )}
              >
                {label}
                {value === "yearly" && typicalFreeMonths > 0 ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors",
                      cycle === "yearly" ? "bg-emerald-400 text-navy" : "bg-emerald-50 text-emerald-700"
                    )}
                  >
                    {typicalFreeMonths} ay hediye
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </Reveal>

      {/* needs planner */}
      <Reveal delay={80}>
        <div className="mx-auto mt-10 max-w-4xl overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-br from-white via-[#F5F7FF] to-[#E9EDFF] p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-extrabold text-dark">
                <Sparkles className="h-4 w-4 text-brand" />
                Size hangi plan uygun?
              </p>
              <p className="mt-0.5 text-xs text-muted">İhtiyacınızı kaydırarak seçin, size uygun planı biz bulalım.</p>
            </div>
            <span
              key={`${recommended.id}-${guided}`}
              className={cn(
                "anim-pop-in mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold sm:mt-0",
                guided ? "bg-brand text-white shadow-lifted" : "bg-white text-muted shadow-subtle"
              )}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              {guided ? `Önerilen: ${recommended.name}` : "Kaydırmaya başlayın"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
            <Slider
              icon={Map}
              label="Aynı anda yayında kaç turunuz olacak?"
              value={tours}
              min={1}
              max={100}
              suffix="tur"
              onChange={(value) => updateNeeds(value, users)}
            />
            <Slider
              icon={Users}
              label="Panelde kaç kişi çalışacak?"
              value={users}
              min={1}
              max={20}
              suffix="kişi"
              onChange={(value) => updateNeeds(tours, value)}
            />
          </div>
        </div>
      </Reveal>

      {/* plans */}
      <div
        role="radiogroup"
        aria-label="Plan seçimi"
        className={cn(
          "mt-10 grid grid-cols-1 gap-6",
          sorted.length === 2 ? "lg:grid-cols-2" : sorted.length >= 3 ? "lg:grid-cols-3" : ""
        )}
      >
        {sorted.map((pkg, index) => (
          <Reveal key={pkg.id} delay={index * 110}>
            <PlanCard
              pkg={pkg}
              cycle={cycle}
              isSelected={pkg.id === selected.id}
              isPopular={index === popularIndex && sorted.length > 1}
              isRecommended={guided && pkg.id === recommended.id}
              isTrial={pkg.id === trialPackageId}
              fitsNeeds={guided ? fits(pkg, tours, users) : null}
              onSelect={() => setSelectedId(pkg.id)}
            />
          </Reveal>
        ))}
      </div>

      {/* selection summary */}
      <Reveal delay={100}>
        <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-2xl bg-navy p-5 text-white shadow-lifted-lg sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <div key={selected.id} className="anim-slide-up">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-soft">Seçiminiz</p>
            <p className="mt-1 text-xl font-extrabold">
              {selected.name}
              <span className="ml-2 text-base font-semibold text-white/70">
                {formatCurrency(cycle === "monthly" ? selected.monthlyPrice : selected.yearlyPrice, selected.currency)}
                {cycle === "monthly" ? "/ay" : "/yıl"}
              </span>
            </p>
            <p className="mt-1 text-xs text-white/65">
              {limitLabel(selected.maxTours)} aktif tur · {limitLabel(selected.maxUsers)} kullanıcı
              {selected.id === trialPackageId ? ` · ${TRIAL_DAYS} gün ücretsiz deneme` : " · kayıt olunca hemen aktif"}
            </p>
          </div>
          <Link href={`/register?plan=${selected.id}`} className="group mt-4 block sm:mt-0 sm:shrink-0">
            <Button size="lg" className="marketing-shine h-12 w-full bg-white px-7 text-base text-dark hover:bg-white/90 sm:w-auto">
              {selected.id === trialPackageId ? "Ücretsiz denemeyi başlat" : `${selected.name} ile başla`}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>
      </Reveal>

      {/* detailed comparison */}
      <Reveal delay={120}>
        <div className="mt-16">
          <h3 className="text-center text-xl font-extrabold tracking-tight text-dark sm:text-2xl">Planları ayrıntılı karşılaştırın</h3>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-white shadow-card">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-white p-4 text-xs font-bold uppercase tracking-wider text-muted">Özellik</th>
                  {sorted.map((pkg) => (
                    <th
                      key={pkg.id}
                      className={cn("p-4 text-center transition-colors", pkg.id === selected.id ? "bg-brand/[0.07]" : "")}
                    >
                      <button type="button" onClick={() => setSelectedId(pkg.id)} className="mx-auto block">
                        <span className="block text-sm font-extrabold text-dark">{pkg.name}</span>
                        <span className="block text-xs font-semibold text-brand">
                          {formatCurrency(cycle === "monthly" ? pkg.monthlyPrice : pkg.yearlyPrice, pkg.currency)}
                          {cycle === "monthly" ? "/ay" : "/yıl"}
                        </span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Aktif tur" sorted={sorted} selectedId={selected.id} render={(pkg) => <Value text={limitLabel(pkg.maxTours)} unlimited={pkg.maxTours === null} />} />
                <CompareRow label="Kullanıcı (ekip hesabı)" sorted={sorted} selectedId={selected.id} render={(pkg) => <Value text={limitLabel(pkg.maxUsers)} unlimited={pkg.maxUsers === null} />} />
                <CompareRow label="Kampanya ve indirim kodu" sorted={sorted} selectedId={selected.id} render={(pkg) => <Value text={limitLabel(pkg.maxCampaigns)} unlimited={pkg.maxCampaigns === null} />} />
                <CompareRow label="Depolama alanı (görseller)" sorted={sorted} selectedId={selected.id} render={(pkg) => <Value text={formatStorageMb(pkg.maxStorageMb)} unlimited={pkg.maxStorageMb === null} />} />
                <CompareRow label="Blog yazısı" sorted={sorted} selectedId={selected.id} render={(pkg) => (pkg.features.blog === false ? <Mark on={false} /> : <Value text={limitLabel(pkg.maxBlogPosts)} unlimited={pkg.maxBlogPosts === null} />)} />
                <CompareRow label="Tur takvimi" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.calendar !== false} />} />
                <CompareRow label="Müşteri yorumlarına yanıt verme" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.reviewReplies !== false} />} />
                <CompareRow label="Premium ve Adventure tasarım yönleri" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.premiumDesigns !== false} />} />
                <CompareRow label="Gelişmiş raporlar (huni, kaynaklar)" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.advancedReports !== false} />} />
                <CompareRow label="Raporları CSV olarak indirme" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.reporting !== false} />} />
                <CompareRow label="Özel alan adı desteği (alan adı ücreti plana dahil değil)" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.customDomainEnabled} />} />
                <CompareRow label="Sitede Turventa imzasını kaldırma" sorted={sorted} selectedId={selected.id} render={(pkg) => <Mark on={pkg.features.removeBranding === true} />} />
                {INCLUDED_EVERYWHERE.map((label) => (
                  <CompareRow key={label} label={label} sorted={sorted} selectedId={selected.id} render={() => <Mark on />} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>

      <Reveal delay={150}>
        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { icon: Gift, title: `${TRIAL_DAYS} gün ücretsiz`, text: "En uygun planda deneme süresi" },
            { icon: BadgeCheck, title: "Kredi kartı gerekmez", text: "Kayıt olurken kart bilgisi istenmez" },
            { icon: Crown, title: "Taahhüt yok", text: "İstediğiniz zaman bırakabilirsiniz" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-subtle">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-dark">{item.title}</span>
                  <span className="block text-xs text-muted">{item.text}</span>
                </span>
              </div>
            );
          })}
        </div>
      </Reveal>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────── */

function Slider({
  icon: Icon,
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-dark">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand shadow-subtle">
            <Icon className="h-4 w-4" />
          </span>
          {label}
        </label>
        <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-sm font-extrabold tabular-nums text-brand shadow-subtle">
          {value} {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full outline-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-brand [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow-lifted"
        style={{ background: `linear-gradient(to right, #4F6BFF ${percent}%, #D7DDF5 ${percent}%)` }}
      />
    </div>
  );
}

function PriceTag({ price, currency, cycle, pkg }: { price: number; currency: string; cycle: Cycle; pkg: PackageDTO }) {
  const animated = useAnimatedNumber(price, 600, true);
  const freeMonths = monthsFreeOnYearly(pkg);
  return (
    <div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-4xl font-extrabold tabular-nums tracking-tight text-dark">
          {price <= 0 ? "Ücretsiz" : formatCurrency(Math.round(animated), currency)}
        </span>
        {price > 0 ? <span className="text-sm font-medium text-muted">{cycle === "monthly" ? "/ay" : "/yıl"}</span> : null}
      </div>
      <p className="mt-1 h-4 text-xs font-semibold text-emerald-600">
        {cycle === "yearly" && price > 0
          ? `Aylık ${formatCurrency(Math.round(price / 12), currency)}'ye denk${freeMonths > 0 ? ` · ${freeMonths} ay hediye` : ""}`
          : ""}
      </p>
    </div>
  );
}

function PlanCard({
  pkg,
  cycle,
  isSelected,
  isPopular,
  isRecommended,
  isTrial,
  fitsNeeds,
  onSelect,
}: {
  pkg: PackageDTO;
  cycle: Cycle;
  isSelected: boolean;
  isPopular: boolean;
  isRecommended: boolean;
  isTrial: boolean;
  fitsNeeds: boolean | null;
  onSelect: () => void;
}) {
  const price = cycle === "monthly" ? pkg.monthlyPrice : pkg.yearlyPrice;
  const reporting = pkg.features.reporting !== false;

  return (
    <div
      role="radio"
      aria-checked={isSelected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative flex h-full cursor-pointer flex-col rounded-3xl border-2 bg-white p-7 outline-none transition-all duration-500 focus-visible:ring-4 focus-visible:ring-brand/25",
        isSelected
          ? "border-brand shadow-[0_30px_60px_-24px_rgba(79,107,255,0.55)] lg:-translate-y-2"
          : "border-border shadow-card hover:-translate-y-1 hover:border-brand/40 hover:shadow-lifted"
      )}
    >
      {/* badges */}
      <div className="absolute -top-3.5 left-0 right-0 flex justify-center gap-2">
        {isPopular ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-[11px] font-bold text-white shadow-lifted">
            <Crown className="h-3 w-3" /> En çok tercih edilen
          </span>
        ) : null}
        {isRecommended ? (
          <span className="anim-pop-in inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white shadow-lifted">
            <BadgeCheck className="h-3 w-3" /> Size uygun
          </span>
        ) : null}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-dark">{pkg.name}</h3>
          {pkg.description ? <p className="mt-1 text-sm leading-relaxed text-muted">{pkg.description}</p> : null}
        </div>
        <span
          aria-hidden
          className={cn(
            "mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300",
            isSelected ? "border-brand bg-brand text-white" : "border-border text-transparent"
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="mt-5">
        <PriceTag price={price} currency={pkg.currency} cycle={cycle} pkg={pkg} />
      </div>

      <div className="mt-1">
        {isTrial ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Gift className="h-3.5 w-3.5" /> {TRIAL_DAYS} gün ücretsiz deneme
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
            <Sparkles className="h-3.5 w-3.5" /> Kayıt olunca hemen aktif
          </span>
        )}
      </div>

      {/* limits */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Limit icon={Map} value={pkg.maxTours} label="aktif tur" />
        <Limit icon={Users} value={pkg.maxUsers} label="kullanıcı" />
      </div>

      {fitsNeeds !== null ? (
        <p
          className={cn(
            "mt-3 flex items-center gap-1.5 text-xs font-semibold",
            fitsNeeds ? "text-emerald-600" : "text-amber-600"
          )}
        >
          {fitsNeeds ? <Check className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
          {fitsNeeds ? "Seçtiğiniz ihtiyacı karşılar" : "Seçtiğiniz ihtiyaç için limit yetersiz"}
        </p>
      ) : null}

      <ul className="mt-5 flex-1 space-y-2.5">
        <FeatureLine on>{pkg.maxCampaigns === null ? "Sınırsız kampanya" : `${pkg.maxCampaigns} kampanya`}</FeatureLine>
        <FeatureLine on>{pkg.maxStorageMb === null ? "Sınırsız depolama alanı" : `${formatStorageMb(pkg.maxStorageMb)} depolama alanı`}</FeatureLine>
        <FeatureLine on={pkg.features.blog !== false}>
          {pkg.features.blog === false ? "Blog yönetimi" : pkg.maxBlogPosts === null ? "Sınırsız blog yazısı" : `${pkg.maxBlogPosts} blog yazısı`}
        </FeatureLine>
        <FeatureLine on={pkg.features.calendar !== false}>Tur takvimi</FeatureLine>
        <FeatureLine on={pkg.features.reviewReplies !== false}>Müşteri yorumlarına yanıt verme</FeatureLine>
        <FeatureLine on={pkg.features.premiumDesigns !== false}>Premium ve Adventure tasarımlar</FeatureLine>
        <FeatureLine on={pkg.features.advancedReports !== false}>Gelişmiş raporlar</FeatureLine>
        <FeatureLine on={reporting}>Raporları CSV olarak indirme</FeatureLine>
        <FeatureLine on={pkg.customDomainEnabled}>Özel alan adı desteği (alan adı ücreti ayrı)</FeatureLine>
        <FeatureLine on={pkg.features.removeBranding === true}>Turventa imzasını kaldırma</FeatureLine>
        <FeatureLine on>Markalı web sitesi ve online rezervasyon</FeatureLine>
        <FeatureLine on>Müşteri takibi (CRM)</FeatureLine>
        <FeatureLine on>Ekip yetkilendirme</FeatureLine>
      </ul>

      <Link
        href={`/register?plan=${pkg.id}`}
        onClick={(event) => event.stopPropagation()}
        className="group mt-7 block"
      >
        <Button
          size="lg"
          variant={isSelected ? "default" : "outline"}
          className={cn("h-12 w-full text-base transition-transform hover:scale-[1.02] active:scale-[0.98]", isSelected && "marketing-shine")}
        >
          {isTrial ? "Ücretsiz Dene" : `${pkg.name} ile Başla`}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Button>
      </Link>
    </div>
  );
}

function Limit({ icon: Icon, value, label }: { icon: React.ComponentType<{ className?: string }>; value: number | null; label: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3.5">
      <Icon className="h-4 w-4 text-brand" />
      <p className="mt-2 flex items-center gap-1 text-2xl font-extrabold tabular-nums text-dark">
        {value === null ? <InfinityIcon className="h-6 w-6" /> : value}
      </p>
      <p className="text-xs font-medium text-muted">{value === null ? `sınırsız ${label}` : label}</p>
    </div>
  );
}

function FeatureLine({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("flex items-start gap-2.5 text-sm", on ? "text-dark" : "text-muted/60")}>
      <span
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
          on ? "bg-emerald-50 text-emerald-600" : "bg-surface text-muted/50"
        )}
      >
        {on ? <Check className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
      </span>
      <span className={cn(!on && "line-through decoration-muted/30")}>{children}</span>
    </li>
  );
}

function CompareRow({
  label,
  sorted,
  selectedId,
  render,
}: {
  label: string;
  sorted: PackageDTO[];
  selectedId: string;
  render: (pkg: PackageDTO) => React.ReactNode;
}) {
  return (
    <tr className="border-t border-border">
      <th scope="row" className="sticky left-0 z-10 bg-white p-4 text-sm font-medium text-dark">
        {label}
      </th>
      {sorted.map((pkg) => (
        <td key={pkg.id} className={cn("p-4 text-center transition-colors", pkg.id === selectedId ? "bg-brand/[0.07]" : "")}>
          {render(pkg)}
        </td>
      ))}
    </tr>
  );
}

function Value({ text, unlimited }: { text: string; unlimited: boolean }) {
  return (
    <span className="inline-flex items-center justify-center gap-1 text-sm font-extrabold text-dark">
      {unlimited ? <InfinityIcon className="h-4 w-4 text-brand" /> : null}
      {text}
    </span>
  );
}

function Mark({ on }: { on: boolean }) {
  return on ? (
    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
      <Check className="h-3.5 w-3.5" />
    </span>
  ) : (
    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-surface text-muted/50">
      <Minus className="h-3.5 w-3.5" />
    </span>
  );
}
