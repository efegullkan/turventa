"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import type { AdminAgencyDetailDTO, PackageDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { UsageMeter } from "@/components/billing/usage-meter";
import { AgencyOfferSection } from "@/components/admin/agency-offer-section";
import { AgencyStorageSection } from "@/components/admin/agency-storage-section";
import { SubscriptionBadge, TimeLeft } from "@/components/admin/admin-helpers";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { formatBytes, formatCurrency, formatDate } from "@/lib/utils";

const RENEW_OPTIONS = [
  { days: 30, label: "+1 ay" },
  { days: 90, label: "+3 ay" },
  { days: 365, label: "+1 yıl" },
];
const TRIAL_OPTIONS = [
  { days: 7, label: "+7 gün" },
  { days: 14, label: "+14 gün" },
  { days: 30, label: "+30 gün" },
];

/** yyyy-mm-dd for a date input, from the *local* calendar day — the same day
 * formatDate() shows, whatever the timezone. */
function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** The date the subscription runs to: the trial end while on trial, else the
 * paid period end — falling back to the trial end for a trial that lapsed
 * before ever becoming paid. */
function effectiveEnd(sub: { status: string; trialEndsAt: string | null; currentPeriodEnd: string | null }): string | null {
  return sub.status === "trial" ? sub.trialEndsAt : sub.currentPeriodEnd ?? sub.trialEndsAt;
}

/** The chosen day counts through its last second, so picking today keeps the
 * subscription running until tonight. */
function endOfLocalDay(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59).toISOString();
}

export default function AdminAgencyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAdminAuthContext();
  const [data, setData] = useState<AdminAgencyDetailDTO | null>(null);
  const [packages, setPackages] = useState<PackageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [planChoice, setPlanChoice] = useState("");
  const [endDate, setEndDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  const load = useCallback(() => {
    if (!token) return Promise.resolve();
    return Promise.all([
      apiClient.get<AdminAgencyDetailDTO>(`/admin/agencies/${params.id}`, token),
      apiClient.get<PackageDTO[]>("/admin/packages", token),
    ])
      .then(([detail, pkgs]) => {
        setData(detail);
        setPackages(pkgs);
        setPlanChoice(detail.subscription?.package?.id ?? pkgs.find((pkg) => pkg.isActive)?.id ?? "");
        const sub = detail.subscription;
        setEndDate(toDateInputValue(sub ? effectiveEnd(sub) : null));
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Acente yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, params.id]);

  useEffect(() => {
    load();
  }, [load]);

  /** Runs one admin action, then refreshes — every button below goes through here. */
  async function act(run: () => Promise<unknown>, success: string, failure: string) {
    setBusy(true);
    setNotice(null);
    try {
      await run();
      await load();
      setNotice({ type: "success", text: success });
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiClientError ? err.message : failure });
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;
  if (error || !data || !token) return <p className="text-sm text-rose-600">{error ?? "Acente bulunamadı."}</p>;

  const { agency, subscription, usage, limits, storage } = data;
  const status = subscription?.status ?? null;
  const endsAt = subscription ? effectiveEnd(subscription) : null;
  const lapsed = status === "expired" || status === "cancelled";
  const currentPlanId = subscription?.package?.id ?? "";
  const suspended = agency.status === "suspended";

  return (
    <div className="space-y-6">
      <PageHeader
        title={agency.name}
        subtitle={`${agency.email ?? "e-posta yok"} · kayıt ${formatDate(agency.createdAt)}`}
        actions={
          <>
            <a
              href={`/agency/${agency.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-white px-3 text-sm font-medium text-dark hover:bg-surface"
            >
              <ExternalLink className="h-4 w-4" />
              Siteyi aç
            </a>
            {suspended ? (
              <Button
                disabled={busy}
                onClick={() => act(() => apiClient.post(`/admin/agencies/${params.id}/activate`, {}, token), "Acente yeniden etkinleştirildi.", "İşlem başarısız oldu.")}
              >
                Yeniden etkinleştir
              </Button>
            ) : (
              <Button variant="outline" disabled={busy} onClick={() => setSuspendOpen(true)}>
                Askıya al
              </Button>
            )}
          </>
        }
      />

      {notice ? (
        <p className={`rounded-lg px-4 py-3 text-sm ${notice.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {notice.text}
        </p>
      ) : null}

      {suspended ? (
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4 text-sm text-rose-800">
            <p className="font-medium">Bu acente askıda{agency.suspendedAt ? ` (${formatDate(agency.suspendedAt)})` : ""}</p>
            {agency.suspendedReason ? <p className="mt-1">{agency.suspendedReason}</p> : null}
          </CardContent>
        </Card>
      ) : null}

      {/* subscription at a glance */}
      <Card>
        <CardContent className="grid gap-6 p-5 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Abonelik</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-dark">{subscription?.package?.name ?? "Paket atanmamış"}</h2>
              <SubscriptionBadge status={status} />
            </div>
            {subscription?.package ? (
              <p className="mt-1 text-sm text-muted">
                {subscription.offer && subscription.effectiveMonthlyPrice !== null && subscription.effectiveMonthlyPrice !== subscription.package.monthlyPrice ? (
                  <>
                    <span className="font-semibold text-emerald-700">{formatCurrency(subscription.effectiveMonthlyPrice, subscription.package.currency)} / ay</span>{" "}
                    <span className="line-through">{formatCurrency(subscription.package.monthlyPrice, subscription.package.currency)}</span>
                    <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{subscription.offer.name}</span>
                  </>
                ) : (
                  <>{formatCurrency(subscription.package.monthlyPrice, subscription.package.currency)} / ay</>
                )}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted">Paket seçilene kadar limitler uygulanmaz. Sağdaki bölümden bir paket atayın.</p>
            )}
            {subscription ? (
              <div className="mt-4 flex items-baseline gap-4">
                <div>
                  <p className="text-xs text-muted">Kalan süre</p>
                  <p className="text-2xl font-bold">
                    <TimeLeft status={status} endsAt={endsAt} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">{status === "trial" ? "Deneme bitişi" : lapsed ? "Sona erdi" : "Dönem bitişi"}</p>
                  <p className="text-sm font-semibold text-dark">{endsAt ? formatDate(endsAt) : "—"}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <UsageMeter label="Tur" used={usage.tourCount} limit={limits.maxTours} />
            <UsageMeter label="Aktif kullanıcı" used={usage.userCount} limit={limits.maxUsers} />
            <UsageMeter label="Kampanya" used={usage.campaignCount} limit={limits.maxCampaigns} />
            <UsageMeter label="Depolama" used={storage.usedBytes} limit={storage.limitBytes} formatValue={formatBytes} />
            {limits.features.blog === false ? null : <UsageMeter label="Blog yazısı" used={usage.blogPostCount} limit={limits.maxBlogPosts} />}
            <p className="text-xs text-muted sm:col-span-2">
              {usage.bookingCount} rezervasyon · son hareket {usage.lastActivityAt ? formatDate(usage.lastActivityAt) : "yok"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* what to do */}
      <Card>
        <CardHeader>
          <CardTitle>Abonelik işlemleri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <p className="text-sm font-semibold text-dark">Paket</p>
            <p className="text-xs text-muted">{subscription ? "Acentenin paketini değiştirin." : "Bu acenteye bir paket atayın."}</p>
            <div className="mt-2 flex max-w-md gap-2">
              <Select value={planChoice} disabled={busy} onChange={(event) => setPlanChoice(event.target.value)} className="flex-1">
                {packages
                  .filter((pkg) => pkg.isActive || pkg.id === currentPlanId)
                  .map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatCurrency(pkg.monthlyPrice, pkg.currency)}/ay
                    </option>
                  ))}
              </Select>
              <Button
                variant="outline"
                disabled={busy || !planChoice || planChoice === currentPlanId}
                onClick={() =>
                  act(() => apiClient.patch(`/admin/subscriptions/${params.id}/plan`, { packageId: planChoice }, token), "Paket güncellendi.", "Paket değiştirilemedi.")
                }
              >
                {subscription ? "Değiştir" : "Ata"}
              </Button>
            </div>
          </div>

          <AgencyStorageSection key={String(storage.overrideMb)} agencyId={params.id} token={token} storage={storage} busy={busy} act={act} />

          {subscription ? (
            <>
              <AgencyOfferSection
                agencyId={params.id}
                token={token}
                subscription={subscription}
                packages={packages}
                busy={busy}
                act={act}
              />

              <div className="border-t border-border pt-5">
                <p className="text-sm font-semibold text-dark">Bitiş tarihi</p>
                <p className="text-xs text-muted">
                  Takvimden herhangi bir gün seçin; geçmiş bir tarih de olur. Geçmiş tarih aboneliği hemen sona erdirir, ileri tarih
                  süresi dolmuş bir aboneliği yeniden açar.
                </p>
                <div className="mt-2 flex max-w-xs gap-2">
                  <Input type="date" value={endDate} disabled={busy} onChange={(event) => setEndDate(event.target.value)} className="flex-1" />
                  <Button
                    variant="outline"
                    disabled={busy || !endDate || endDate === toDateInputValue(endsAt)}
                    onClick={() =>
                      act(
                        () => apiClient.patch(`/admin/subscriptions/${params.id}/end-date`, { endsAt: endOfLocalDay(endDate) }, token),
                        "Bitiş tarihi güncellendi.",
                        "Bitiş tarihi değiştirilemedi."
                      )
                    }
                  >
                    Kaydet
                  </Button>
                </div>
              </div>

              <div className="border-t border-border pt-5">
                <p className="text-sm font-semibold text-dark">
                  Ödeme alındı — süre ekle
                </p>
                <p className="text-xs text-muted">
                  {lapsed
                    ? "Süresi dolmuş aboneliği yeniden aktifleştirir ve süreyi bugünden başlatır."
                    : status === "trial"
                      ? "Denemeyi ücretli aboneliğe çevirir."
                      : "Mevcut bitiş tarihine ekler."}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {RENEW_OPTIONS.map((option) => (
                    <Button
                      key={option.days}
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        act(() => apiClient.post(`/admin/subscriptions/${params.id}/renew`, { days: option.days }, token), `Süre eklendi (${option.label}).`, "Süre eklenemedi.")
                      }
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>

              {status === "trial" ? (
                <div className="border-t border-border pt-5">
                  <p className="text-sm font-semibold text-dark">Denemeyi uzat</p>
                  <p className="text-xs text-muted">Ücretli aboneliğe çevirmeden deneme süresine gün ekler.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TRIAL_OPTIONS.map((option) => (
                      <Button
                        key={option.days}
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          act(() => apiClient.post(`/admin/subscriptions/${params.id}/extend-trial`, { days: option.days }, token), `Deneme uzatıldı (${option.label}).`, "Deneme uzatılamadı.")
                        }
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : null}

              {status !== "cancelled" ? (
                <div className="border-t border-border pt-5">
                  <p className="text-sm font-semibold text-dark">Aboneliği iptal et</p>
                  <p className="text-xs text-muted">Acente verileri silinmez; süre eklenerek yeniden açılabilir.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    disabled={busy}
                    onClick={() =>
                      window.confirm("Bu aboneliği iptal etmek istediğinize emin misiniz?") &&
                      act(() => apiClient.patch(`/admin/subscriptions/${params.id}/status`, { status: "cancelled" }, token), "Abonelik iptal edildi.", "İptal edilemedi.")
                    }
                  >
                    İptal et
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-rose-200">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-rose-700">Acenteyi sil</p>
            <p className="text-xs text-muted">Acente, web sitesi, turlar, rezervasyonlar, müşteriler ve ekip hesapları kalıcı olarak silinir. Geri alınamaz.</p>
          </div>
          <Button variant="danger" size="sm" onClick={() => { setConfirmName(""); setNotice(null); setDeleteOpen(true); }}>
            <Trash2 className="h-4 w-4" />
            Sil
          </Button>
        </CardContent>
      </Card>

      <Modal open={suspendOpen} onClose={() => setSuspendOpen(false)} title="Acenteyi askıya al" description="Panele ve herkese açık siteye erişim anında kapanır.">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSuspendOpen(false);
            void act(() => apiClient.post(`/admin/agencies/${params.id}/suspend`, { reason: suspendReason }, token), "Acente askıya alındı.", "İşlem başarısız oldu.").then(() => setSuspendReason(""));
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reason" className="mb-1.5 block text-sm font-medium text-dark">Neden</label>
            <Textarea id="reason" value={suspendReason} onChange={(event) => setSuspendReason(event.target.value)} required placeholder="Örn. ödeme gecikmesi, kötüye kullanım..." />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setSuspendOpen(false)}>Vazgeç</Button>
            <Button type="submit" variant="danger">Askıya al</Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Acenteyi kalıcı olarak sil" description="Bu işlem geri alınamaz.">
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            try {
              await apiClient.delete(`/admin/agencies/${params.id}`, token, { confirmName });
              router.replace("/admin/acenteler");
            } catch (err) {
              setNotice({ type: "error", text: err instanceof ApiClientError ? err.message : "Silinemedi." });
              setDeleteOpen(false);
              setBusy(false);
            }
          }}
          className="space-y-4"
        >
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            <strong>{agency.name}</strong> ve bu acenteye ait tüm veriler silinecek.
          </p>
          <div>
            <label htmlFor="confirmName" className="mb-1.5 block text-sm font-medium text-dark">Onaylamak için acente adını yazın</label>
            <Input id="confirmName" value={confirmName} onChange={(event) => setConfirmName(event.target.value)} placeholder={agency.name} autoComplete="off" required />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)} disabled={busy}>Vazgeç</Button>
            <Button type="submit" variant="danger" disabled={busy || !confirmName.trim()}>{busy ? "Siliniyor..." : "Kalıcı olarak sil"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
