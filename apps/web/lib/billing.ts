import type { BillingOverviewDTO, PackageDTO } from "@turventa/shared";
import { formatStorageMb } from "./utils";

export const PLAN_PATH = "/dashboard/plan";

export type MeterTone = "ok" | "warn" | "full";

export function usagePercent(used: number, limit: number | null): number | null {
  if (limit === null) return null;
  if (limit <= 0) return 100;
  return Math.min(100, Math.round((used / limit) * 100));
}

export function meterTone(percent: number | null): MeterTone {
  if (percent === null) return "ok";
  if (percent >= 100) return "full";
  if (percent >= 80) return "warn";
  return "ok";
}

export function limitShort(value: number | null): string {
  return value === null ? "Sınırsız" : String(value);
}

export interface PlanGain {
  label: string;
  from: string;
  to: string;
}

/** What moving from `current` to `next` actually unlocks — only real
 * differences, so the upsell copy never claims something the plan doesn't give. */
export function upgradeGains(current: PackageDTO | null, next: PackageDTO): PlanGain[] {
  const gains: PlanGain[] = [];
  const limit = (label: string, from: number | null | undefined, to: number | null) => {
    if (from !== to) gains.push({ label, from: limitShort(from ?? 0), to: limitShort(to) });
  };
  limit("Tur", current?.maxTours, next.maxTours);
  limit("Kullanıcı", current?.maxUsers, next.maxUsers);
  limit("Kampanya", current?.maxCampaigns, next.maxCampaigns);
  if ((current?.maxStorageMb ?? null) !== next.maxStorageMb) {
    gains.push({ label: "Depolama", from: formatStorageMb(current?.maxStorageMb ?? 0), to: formatStorageMb(next.maxStorageMb) });
  }
  // With blog management locked, the post limit is meaningless — the flag below covers it.
  if (current?.features.blog !== false) limit("Blog yazısı", current?.maxBlogPosts, next.maxBlogPosts);

  const flag = (label: string, wasOn: boolean, willBeOn: boolean, from = "Yok", to = "Dahil") => {
    if (!wasOn && willBeOn) gains.push({ label, from, to });
  };
  flag("Tasarım yönü", current?.features.premiumDesigns !== false, next.features.premiumDesigns !== false, "1 (Modern)", "3 yön");
  flag("Blog yönetimi", current?.features.blog !== false, next.features.blog !== false);
  flag("Tur takvimi", current?.features.calendar !== false, next.features.calendar !== false);
  flag("Yorumlara yanıt", current?.features.reviewReplies !== false, next.features.reviewReplies !== false);
  flag("Gelişmiş raporlar", current?.features.advancedReports !== false, next.features.advancedReports !== false);
  flag("Özel alan adı", Boolean(current?.customDomainEnabled), next.customDomainEnabled);
  flag("CSV dışa aktarma", current?.features.reporting !== false, next.features.reporting !== false);
  flag("Turventa imzasını kaldırma", current?.features.removeBranding === true, next.features.removeBranding === true);
  return gains;
}

export interface PlanFeatureLine {
  label: string;
  included: boolean;
}

function upTo(value: number | null, singular: string, unlimited: string): string {
  return value === null ? unlimited : `${value} ${singular}`;
}

export function planFeatureLines(pkg: PackageDTO): PlanFeatureLine[] {
  return [
    { label: upTo(pkg.maxTours, "tura kadar", "Sınırsız tur"), included: true },
    { label: upTo(pkg.maxUsers, "ekip kullanıcısına kadar", "Sınırsız ekip kullanıcısı"), included: true },
    { label: upTo(pkg.maxCampaigns, "kampanyaya kadar", "Sınırsız kampanya"), included: true },
    { label: pkg.maxStorageMb === null ? "Sınırsız depolama alanı" : `${formatStorageMb(pkg.maxStorageMb)} depolama alanı`, included: true },
    pkg.features.blog === false
      ? { label: "Blog yönetimi", included: false }
      : { label: upTo(pkg.maxBlogPosts, "blog yazısına kadar", "Sınırsız blog yazısı"), included: true },
    { label: "Tur takvimi", included: pkg.features.calendar !== false },
    { label: "Müşteri yorumlarına yanıt verme", included: pkg.features.reviewReplies !== false },
    { label: "Premium ve Adventure tasarımlar", included: pkg.features.premiumDesigns !== false },
    { label: "Gelişmiş raporlar (dönüşüm, kaynaklar)", included: pkg.features.advancedReports !== false },
    { label: "Raporları CSV olarak indirme", included: pkg.features.reporting !== false },
    { label: "Özel alan adı (alan adı ücreti ayrı)", included: pkg.customDomainEnabled },
    { label: "Sitede Turventa imzasını kaldırma", included: pkg.features.removeBranding === true },
  ];
}

export type LimitKind = "tours" | "users" | "campaigns" | "blog";

export interface LimitPressure {
  kind: LimitKind;
  noun: string;
  used: number;
  limit: number;
  percent: number;
}

const LIMIT_NOUNS: Record<LimitKind, string> = {
  tours: "tur",
  users: "kullanıcı",
  campaigns: "kampanya",
  blog: "blog yazısı",
};

export function limitFor(pkg: PackageDTO, kind: LimitKind): number | null {
  return { tours: pkg.maxTours, users: pkg.maxUsers, campaigns: pkg.maxCampaigns, blog: pkg.maxBlogPosts }[kind];
}

export function usedFor(billing: BillingOverviewDTO, kind: LimitKind): number {
  const { usage } = billing;
  return { tours: usage.tourCount, users: usage.userCount, campaigns: usage.campaignCount, blog: usage.blogPostCount }[kind];
}

export function limitNoun(kind: LimitKind): string {
  return LIMIT_NOUNS[kind];
}

/** The limit the agency is closest to hitting (80%+), if any. */
export function limitPressure(billing: BillingOverviewDTO): LimitPressure | null {
  const pkg = billing.currentPackage;
  if (!pkg) return null;
  const candidates: LimitPressure[] = [];
  for (const kind of ["tours", "users", "campaigns", "blog"] as const) {
    // A locked feature has no allowance to run out of.
    if (kind === "blog" && pkg.features.blog === false) continue;
    const limit = limitFor(pkg, kind);
    const used = usedFor(billing, kind);
    const percent = usagePercent(used, limit);
    if (limit !== null && percent !== null && percent >= 80) {
      candidates.push({ kind, noun: LIMIT_NOUNS[kind], used, limit, percent });
    }
  }
  return candidates.sort((a, b) => b.percent - a.percent)[0] ?? null;
}

export const STATUS_LABELS: Record<string, string> = {
  trial: "Ücretsiz deneme",
  active: "Aktif",
  expired: "Süresi doldu",
  cancelled: "İptal edildi",
};
