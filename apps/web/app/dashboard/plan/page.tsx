"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  CreditCard,
  Crown,
  Minus,
  BadgePercent,
  Rocket,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { BillingOverviewDTO, BillingPlanOptionDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { UsageMeter } from "@/components/billing/usage-meter";
import { OfferCodeBox } from "@/components/billing/offer-code-box";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { clearAuthToken } from "@/lib/auth";
import { useAuthContext } from "@/lib/auth-context";
import { useBilling } from "@/lib/billing-context";
import { planFeatureLines, STATUS_LABELS, upgradeGains } from "@/lib/billing";
import { cn, formatBytes, formatCurrency, formatDate } from "@/lib/utils";
import { offerHeadline } from "@/lib/offers";

function yearlyMonthsFree(plan: BillingPlanOptionDTO["package"]): number {
  if (plan.monthlyPrice <= 0) return 0;
  const gap = plan.monthlyPrice * 12 - plan.yearlyPrice;
  return gap > 0 ? Math.round(gap / plan.monthlyPrice) : 0;
}

function CountdownRing({ days, total, urgent }: { days: number | null; total: number | null; urgent: boolean }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const left = days !== null && total ? Math.min(1, Math.max(0, days / total)) : 0;

  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="9" className="stroke-white/15" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - left)}
          className={cn("transition-all duration-700", urgent ? "stroke-rose-400" : "stroke-emerald-300")}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold tabular-nums leading-none">{days ?? "–"}</span>
        <span className="mt-1 text-xs font-medium text-white/70">gün kaldı</span>
      </div>
    </div>
  );
}

export default function PlanPage() {
  const { token, agency } = useAuthContext();
  const { billing, isLoading, setBilling } = useBilling();

  const [pendingPlan, setPendingPlan] = useState<BillingPlanOptionDTO | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [password, setPassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (isLoading || !billing) {
    return (
      <div className="space-y-6">
        <PageHeader title="Plan & Ödeme" subtitle="Aboneliğinizi, kullanımınızı ve ödeme durumunuzu yönetin." />
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  const { subscription, currentPackage, usage, plans, nextPackage, isTopPlan } = billing;
  const status = subscription?.status ?? null;
  const lapsed = status === "expired" || status === "cancelled";
  const isTrial = status === "trial";
  const days = subscription?.daysRemaining ?? null;
  const urgent = lapsed || (days !== null && days <= 7);
  const endDate = isTrial ? subscription?.trialEndsAt : subscription?.currentPeriodEnd;
  const offer = subscription?.offer ?? null;
  const currentPlanOption = plans.find((plan) => plan.relation === "current") ?? null;
  const currentPrice = currentPlanOption?.price ?? currentPackage?.monthlyPrice ?? 0;
  const currentHasOffer = currentPlanOption !== null && currentPlanOption.price !== currentPlanOption.listPrice;

  async function applyOffer(code: string) {
    if (!token) return;
    const data = await apiClient.post<BillingOverviewDTO>("/billing/apply-offer", { code }, token);
    setBilling(data);
    setNotice("Teklifiniz hesabınıza tanımlandı. Yeni fiyatlar aşağıda.");
  }

  async function confirmChange() {
    if (!token || !pendingPlan) return;
    setIsChanging(true);
    setChangeError(null);
    try {
      const data = await apiClient.post<BillingOverviewDTO>("/billing/change-plan", { packageId: pendingPlan.package.id }, token);
      setBilling(data);
      setNotice(
        pendingPlan.relation === "upgrade"
          ? `${pendingPlan.package.name} planına geçtiniz. Yeni limitleriniz hemen kullanımda.`
          : `${pendingPlan.package.name} planına geçtiniz.`,
      );
      setPendingPlan(null);
    } catch (err) {
      setChangeError(err instanceof ApiClientError ? err.message : "Plan değiştirilemedi, lütfen tekrar deneyin.");
    } finally {
      setIsChanging(false);
    }
  }

  async function deleteAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.delete("/billing/account", token, {
        password,
        confirmName,
      });
      clearAuthToken();
      window.location.href = "/";
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : "Hesap silinemedi, lütfen tekrar deneyin.");
      setIsDeleting(false);
    }
  }

  const agencyName = agency?.name ?? "";

  return (
    <div className="space-y-6">
      <PageHeader title="Plan & Ödeme" subtitle="Aboneliğinizi, kullanımınızı ve ödeme durumunuzu yönetin." />

      {notice ? (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <Check className="h-4 w-4" />
          {notice}
        </p>
      ) : null}

      {/* current plan + countdown */}
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl p-6 text-white shadow-lifted sm:p-8",
          urgent
            ? "bg-gradient-to-br from-[#4A0D1C] via-[#8E1B3A] to-[#BE123C]"
            : "bg-gradient-to-br from-[#0B1F4D] via-[#1D3FBF] to-[#4F6BFF]",
        )}
      >
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/60">Mevcut planınız</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <h2 className="flex items-center gap-2 text-3xl font-extrabold">
                {isTopPlan ? <Crown className="h-7 w-7 text-amber-300" /> : null}
                {currentPackage?.name ?? "Plan yok"}
              </h2>
              {status ? (
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{STATUS_LABELS[status] ?? status}</span>
              ) : null}
            </div>
            {currentPackage ? (
              <>
                <p className="mt-2 text-sm text-white/75">
                  {currentHasOffer ? (
                    <>
                      <span className="font-semibold text-white">
                        {currentPrice <= 0 ? "Ücretsiz" : formatCurrency(currentPrice, currentPackage.currency)}
                      </span>
                      {currentPrice > 0 ? " / ay" : ""}{" "}
                      <span className="line-through opacity-70">
                        {formatCurrency(currentPackage.monthlyPrice, currentPackage.currency)}
                      </span>
                    </>
                  ) : (
                    <>{formatCurrency(currentPackage.monthlyPrice, currentPackage.currency)} / ay</>
                  )}
                  {isTrial ? " · deneme süresince ücretsiz" : ""}
                </p>
                {currentHasOffer && offer ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <BadgePercent className="h-3.5 w-3.5" />
                    {offer.name}
                    {offer.endsAt ? ` · ${formatDate(offer.endsAt)} tarihine kadar` : " · süresiz"}
                  </p>
                ) : null}
              </>
            ) : null}

            <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {subscription?.currentPeriodStart ? (
                <div>
                  <dt className="text-xs text-white/55">Dönem başlangıcı</dt>
                  <dd className="font-semibold">{formatDate(subscription.currentPeriodStart)}</dd>
                </div>
              ) : null}
              {endDate ? (
                <div>
                  <dt className="text-xs text-white/55">{lapsed ? "Sona erdi" : isTrial ? "Deneme bitişi" : "Yenileme / bitiş"}</dt>
                  <dd className="font-semibold">{formatDate(endDate)}</dd>
                </div>
              ) : null}
            </dl>

            {lapsed ? (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-white/10 px-3 py-2.5 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                Aboneliğiniz sona erdi. Hesabınız salt okunur modda ve web siteniz ziyaretçilere kapalı; verileriniz silinmeden saklanıyor.
                Planınızı yenilemek için Turventa ekibiyle iletişime geçin (Destek sayfası: /destek).
              </p>
            ) : null}
          </div>

          <CountdownRing days={lapsed ? 0 : days} total={subscription?.totalDays ?? null} urgent={urgent} />
        </div>
      </div>

      {/* usage */}
      <Card>
        <CardHeader>
          <CardTitle>Kullanımınız</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <UsageMeter label="Tur" used={usage.tourCount} limit={currentPackage?.maxTours ?? null} />
          <UsageMeter label="Aktif kullanıcı" used={usage.userCount} limit={currentPackage?.maxUsers ?? null} />
          <UsageMeter label="Kampanya" used={usage.campaignCount} limit={currentPackage?.maxCampaigns ?? null} />
          {currentPackage?.features.blog === false ? null : (
            <UsageMeter label="Blog yazısı" used={usage.blogPostCount} limit={currentPackage?.maxBlogPosts ?? null} />
          )}
          <UsageMeter label="Depolama alanı" used={billing.storage.usedBytes} limit={billing.storage.limitBytes} formatValue={formatBytes} />
        </CardContent>
      </Card>

      {/* plans */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-dark">{isTopPlan ? "Planlar" : "Planınızı yükseltin"}</h2>
            <p className="text-sm text-muted">
              {isTopPlan
                ? "En yüksek plandasınız; diğer planlara dilediğinizde geçebilirsiniz."
                : "Acentenizle birlikte büyüyen limitler ve özellikler."}
            </p>
          </div>
        </div>

        <div className={cn("grid gap-4", plans.length >= 3 ? "lg:grid-cols-3" : plans.length === 2 ? "lg:grid-cols-2" : "")}>
          {plans.map((plan) => {
            const pkg = plan.package;
            const isCurrent = plan.relation === "current";
            const isNext = nextPackage?.id === pkg.id;
            const free = yearlyMonthsFree(pkg);
            return (
              <div
                key={pkg.id}
                className={cn(
                  "relative flex flex-col rounded-2xl border bg-white p-6 shadow-card transition-shadow",
                  isCurrent
                    ? "border-brand/40 ring-1 ring-brand/20"
                    : isNext
                      ? "border-brand shadow-lifted ring-2 ring-brand/20"
                      : "border-border",
                )}
              >
                {isNext ? (
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand to-[#7B5CFF] px-3 py-1 text-[11px] font-bold text-white shadow-lifted">
                    <Sparkles className="h-3 w-3" />
                    Önerilen yükseltme
                  </span>
                ) : null}

                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-dark">{pkg.name}</h3>
                  {isCurrent ? <Badge>Mevcut plan</Badge> : null}
                </div>
                {pkg.description ? <p className="mt-1 text-sm text-muted">{pkg.description}</p> : null}

                {plan.price !== plan.listPrice ? (
                  <>
                    <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-3xl font-extrabold tabular-nums text-emerald-700">
                        {plan.price <= 0 ? "Ücretsiz" : formatCurrency(plan.price, pkg.currency)}
                      </span>
                      {plan.price > 0 ? <span className="text-sm text-muted">/ ay</span> : null}
                      <span className="text-sm tabular-nums text-muted line-through">{formatCurrency(plan.listPrice, pkg.currency)}</span>
                    </p>
                    <p className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <BadgePercent className="h-3 w-3" />
                      Özel teklifiniz
                    </p>
                  </>
                ) : (
                  <p className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tabular-nums text-dark">{formatCurrency(pkg.monthlyPrice, pkg.currency)}</span>
                    <span className="text-sm text-muted">/ ay</span>
                  </p>
                )}
                {pkg.yearlyPrice > 0 ? (
                  <p className="mt-0.5 text-xs text-muted">
                    Yıllık {formatCurrency(pkg.yearlyPrice, pkg.currency)}
                    {free > 0 ? <span className="font-semibold text-emerald-600"> · {free} ay hediye</span> : null}
                  </p>
                ) : null}

                <ul className="mt-5 flex-1 space-y-2.5">
                  {planFeatureLines(pkg).map((line) => (
                    <li key={line.label} className={cn("flex items-center gap-2.5 text-sm", line.included ? "text-dark" : "text-muted/60")}>
                      {line.included ? <Check className="h-4 w-4 shrink-0 text-emerald-500" /> : <Minus className="h-4 w-4 shrink-0" />}
                      <span className={line.included ? undefined : "line-through"}>{line.label}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {isCurrent ? (
                    <Button variant="outline" className="w-full" disabled>
                      Şu an bu plandasınız
                    </Button>
                  ) : plan.blockedReason ? (
                    <div>
                      <Button variant="outline" className="w-full" disabled>
                        Bu plana geçilemiyor
                      </Button>
                      <p className="mt-2 text-xs text-amber-700">{plan.blockedReason}</p>
                    </div>
                  ) : (
                    <Button
                      variant={plan.relation === "upgrade" ? "default" : "outline"}
                      className={cn(
                        "w-full",
                        plan.relation === "upgrade" && "bg-gradient-to-r from-brand to-[#7B5CFF] hover:brightness-110",
                      )}
                      onClick={() => {
                        setChangeError(null);
                        setNotice(null);
                        setPendingPlan(plan);
                      }}
                      disabled={lapsed}
                    >
                      {plan.relation === "upgrade" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      {plan.relation === "upgrade" ? "Bu plana yüksel" : "Bu plana geç"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">
          Özel alan adı özelliği olan planlarda alan adının kendisi (ör. acenta1.com) plan fiyatına dahil değildir; kayıt şirketinde yıllık
          olarak ayrıca ücretlendirilir.
        </p>
      </section>

      {/* payment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Ödeme ve fatura
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs text-muted">Sonraki ödeme tutarı</p>
              <p className="mt-1 text-lg font-bold text-dark">
                {currentPackage && !lapsed ? formatCurrency(currentPrice, currentPackage.currency) : "–"}
              </p>
              {currentHasOffer && currentPackage && !lapsed ? (
                <p className="mt-0.5 text-xs text-emerald-700">
                  Liste fiyatı <span className="line-through">{formatCurrency(currentPackage.monthlyPrice, currentPackage.currency)}</span>
                </p>
              ) : null}
            </div>
            <div className="rounded-lg bg-surface p-4">
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <CalendarClock className="h-3.5 w-3.5" />
                {isTrial ? "İlk ödeme tarihi" : "Sonraki yenileme"}
              </p>
              <p className="mt-1 text-lg font-bold text-dark">{endDate && !lapsed ? formatDate(endDate) : "–"}</p>
            </div>
            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs text-muted">Kalan süre</p>
              <p className={cn("mt-1 text-lg font-bold", urgent ? "text-rose-600" : "text-dark")}>
                {lapsed ? "Süre doldu" : days === null ? "–" : `${days} gün`}
              </p>
            </div>
          </div>
          <OfferCodeBox
            className="rounded-lg border border-dashed border-border p-4"
            applied={
              offer
                ? {
                    title: `${offer.name} · ${offerHeadline(offer)}`,
                    detail: offer.endsAt ? `${formatDate(offer.endsAt)} tarihine kadar geçerli` : "Süresiz geçerli",
                  }
                : null
            }
            onApply={applyOffer}
          />
          <p className="text-xs text-muted">
            Kartla otomatik ödeme henüz aktif değil; ödeme ve fatura işlemleriniz Turventa ekibi tarafından yürütülür. Plan değişikliğiniz
            anında uygulanır, aradaki fark yenileme sırasında hesaplanır.
          </p>
        </CardContent>
      </Card>

      {/* danger zone */}
      <Card className="border-rose-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-700">
            <ShieldAlert className="h-4 w-4" />
            Tehlikeli bölge
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-semibold text-dark">Hesabı ve tüm verileri sil</p>
            <p className="mt-1 text-sm text-muted">
              Acenteniz, web siteniz, turlar, rezervasyonlar, müşteriler, blog yazıları ve ekip hesapları kalıcı olarak silinir. Bu işlem
              geri alınamaz.
            </p>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setConfirmName("");
              setPassword("");
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Hesabı sil
          </Button>
        </CardContent>
      </Card>

      {/* plan change confirmation */}
      <Modal
        open={pendingPlan !== null}
        onClose={() => (isChanging ? undefined : setPendingPlan(null))}
        title={pendingPlan ? `${pendingPlan.package.name} planına geç` : undefined}
      >
        {pendingPlan ? (
          <div className="space-y-4">
            {pendingPlan.relation === "upgrade" ? (
              <>
                {upgradeGains(currentPackage, pendingPlan.package).length > 0 ? (
                  <ul className="space-y-2 rounded-lg bg-brand/5 p-4">
                    {upgradeGains(currentPackage, pendingPlan.package).map((gain) => (
                      <li key={gain.label} className="flex items-center gap-2 text-sm">
                        <Rocket className="h-4 w-4 shrink-0 text-brand" />
                        <span className="text-muted">{gain.label}:</span>
                        <span className="font-semibold text-dark">
                          {gain.from} → {gain.to}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="text-sm text-muted">
                  {isTrial
                    ? `Ücretsiz deneme sona erer ve ${formatCurrency(pendingPlan.price, pendingPlan.package.currency)} / ay tutarında ücretli dönem bugün başlar.`
                    : "Yeni limitleriniz hemen kullanıma açılır. Mevcut dönem bitiş tarihiniz değişmez; fiyat farkı yenilemede yansıtılır."}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                Daha küçük bir plana geçiyorsunuz: limitler ve bazı özellikler azalır. Verileriniz silinmez, ancak limitin üzerine
                çıkamazsınız.
              </p>
            )}
            {changeError ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{changeError}</p> : null}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingPlan(null)} disabled={isChanging}>
                Vazgeç
              </Button>
              <Button onClick={confirmChange} disabled={isChanging}>
                {isChanging ? "Uygulanıyor..." : "Planı değiştir"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* account deletion */}
      <Modal
        open={deleteOpen}
        onClose={() => (isDeleting ? undefined : setDeleteOpen(false))}
        title="Hesabı kalıcı olarak sil"
        description="Bu işlem geri alınamaz."
      >
        <form onSubmit={deleteAccount} className="space-y-4">
          <div className="flex gap-2.5 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>{agencyName}</strong> hesabındaki tüm tur, rezervasyon, müşteri, blog ve web sitesi verileri ile ekip hesapları
              silinir. Web siteniz anında yayından kalkar.
            </p>
          </div>
          <div>
            <label htmlFor="confirmName" className="mb-1.5 block text-sm font-medium text-dark">
              Onaylamak için acente adını yazın
            </label>
            <Input
              id="confirmName"
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
              placeholder={agencyName}
              autoComplete="off"
              required
            />
          </div>
          <div>
            <label htmlFor="deletePassword" className="mb-1.5 block text-sm font-medium text-dark">
              Şifreniz
            </label>
            <Input
              id="deletePassword"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {deleteError ? <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{deleteError}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={isDeleting}>
              Vazgeç
            </Button>
            <Button type="submit" variant="danger" disabled={isDeleting || !confirmName.trim() || !password}>
              {isDeleting ? "Siliniyor..." : "Her şeyi kalıcı olarak sil"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
