"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CampaignForm } from "@/components/dashboard/campaign-form";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CampaignDetailDTO, CampaignEffectiveStatus, CampaignPerformanceDTO, DiscountCodeDTO, TourDTO } from "@turventa/shared";

const STATUS_LABELS: Record<CampaignEffectiveStatus, string> = {
  draft: "Taslak",
  scheduled: "Zamanı Gelmedi",
  active: "Aktif",
  expired: "Süresi Doldu",
  paused: "Durduruldu",
  archived: "Arşivlendi",
};

const PERIOD_OPTIONS = [
  { value: "today", label: "Bugün" },
  { value: "last7", label: "Son 7 Gün" },
  { value: "last30", label: "Son 30 Gün" },
  { value: "this_month", label: "Bu Ay" },
  { value: "this_year", label: "Bu Yıl" },
];

export default function CampaignDetailPage() {
  const { token, can } = useAuthContext();
  const canManage = can("campaigns.manage");
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [campaign, setCampaign] = useState<CampaignDetailDTO | null>(null);
  const [tours, setTours] = useState<TourDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [period, setPeriod] = useState("this_year");
  const [performance, setPerformance] = useState<CampaignPerformanceDTO | null>(null);

  const [newCode, setNewCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isSavingCode, setIsSavingCode] = useState(false);

  function load() {
    if (!token) return;
    apiClient
      .get<CampaignDetailDTO>(`/campaigns/${params.id}`, token)
      .then(setCampaign)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Kampanya yüklenemedi."))
      .finally(() => setIsLoading(false));
    apiClient.get<TourDTO[]>("/tours", token).then(setTours);
  }

  useEffect(load, [token, params.id]);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<CampaignPerformanceDTO>(`/campaigns/${params.id}/performance?period=${period}`, token)
      .then(setPerformance)
      .catch(() => undefined);
  }, [token, params.id, period]);

  async function handleAddCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !newCode.trim()) return;
    setCodeError(null);
    setIsSavingCode(true);
    try {
      const code = await apiClient.post<DiscountCodeDTO>(`/campaigns/${params.id}/codes`, { code: newCode }, token);
      setCampaign((prev) => (prev ? { ...prev, codes: [code, ...prev.codes] } : prev));
      setNewCode("");
    } catch (err) {
      setCodeError(err instanceof ApiClientError ? err.message : "Kod eklenemedi.");
    } finally {
      setIsSavingCode(false);
    }
  }

  async function handleToggleCode(codeId: string, isActive: boolean) {
    if (!token) return;
    try {
      const updated = await apiClient.post<DiscountCodeDTO>(`/campaigns/codes/${codeId}/toggle`, { isActive: !isActive }, token);
      setCampaign((prev) => (prev ? { ...prev, codes: prev.codes.map((c) => (c.id === updated.id ? updated : c)) } : prev));
    } catch {
      setCodeError("Kod güncellenemedi.");
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Kampanya" subtitle="Yükleniyor..." />
      </div>
    );
  }

  if (loadError || !campaign) {
    return (
      <div className="space-y-6">
        <PageHeader title="Kampanya" />
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError ?? "Kampanya bulunamadı."}</div>
        <Button variant="outline" onClick={() => router.push("/dashboard/campaigns")}>
          <ArrowLeft className="h-4 w-4" />
          Kampanyalara Dön
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/campaigns" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-dark">
          <ArrowLeft className="h-3.5 w-3.5" />
          Kampanyalar
        </Link>
      </div>

      <PageHeader
        title={campaign.name}
        subtitle={`${formatDate(campaign.startAt)} – ${formatDate(campaign.endAt)}`}
        actions={
          <div className="flex items-center gap-3">
            <Badge variant={campaign.effectiveStatus === "active" ? "success" : "neutral"}>
              {STATUS_LABELS[campaign.effectiveStatus]}
            </Badge>
            {!isEditing && canManage ? (
              <Button variant="outline" onClick={() => setIsEditing(true)}>
                <Pencil className="h-4 w-4" />
                Düzenle
              </Button>
            ) : null}
          </div>
        }
      />

      {isEditing ? (
        <div className="max-w-3xl rounded-lg border border-border bg-white p-6">
          <CampaignForm
            tours={tours}
            campaign={campaign}
            onSaved={() => {
              setIsEditing(false);
              load();
            }}
            onCancel={() => setIsEditing(false)}
          />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-dark">Performans</h2>
            <Select value={period} onChange={(e) => setPeriod(e.target.value)} className="w-40">
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Görüntülenme</p>
                <p className="mt-1 text-xl font-semibold text-dark">{performance?.views ?? "—"}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Tıklama</p>
                <p className="mt-1 text-xl font-semibold text-dark">{performance?.clicks ?? "—"}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted" title="Kampanyayı görüp/tıklayıp sonrasında bir tur detayına bakan oturum sayısı — nedensellik değil, korelasyondur.">
                  Tur Görüntülemeye Geçiş
                </p>
                <p className="mt-1 text-xl font-semibold text-dark">{performance?.sessionsReachingTourView ?? "—"}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted" title="Bu kampanyanın indiriminin gerçekten uygulandığı rezervasyonlar.">
                  Kampanya Kaynaklı Rezervasyon
                </p>
                <p className="mt-1 text-xl font-semibold text-dark">{performance?.attributedBookings ?? "—"}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Kampanya Kaynaklı Satış</p>
                <p className="mt-1 text-xl font-semibold text-dark">{formatCurrency(performance?.attributedSalesAmount ?? 0)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Kod Kullanımı</p>
                <p className="mt-1 text-xl font-semibold text-dark">{performance?.discountCodeUsageCount ?? "—"}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Verilen İndirim Toplamı</p>
                <p className="mt-1 text-xl font-semibold text-dark">{formatCurrency(performance?.totalDiscountGiven ?? 0)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-muted">Görüntüleme → Tıklama</p>
                <p className="mt-1 text-xl font-semibold text-dark">
                  {performance?.viewToClickRate !== null && performance?.viewToClickRate !== undefined ? `%${performance.viewToClickRate}` : "—"}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Kampanya Bilgileri</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <p>
                <span className="text-muted">İndirim: </span>
                <span className="text-dark">
                  {campaign.discountType === "percentage" ? `%${campaign.discountValue}` : formatCurrency(campaign.discountValue)}
                  {campaign.maxDiscountAmount !== null ? ` (en fazla ${formatCurrency(campaign.maxDiscountAmount)})` : ""}
                </span>
              </p>
              <p>
                <span className="text-muted">Minimum Tutar: </span>
                <span className="text-dark">{campaign.minimumAmount !== null ? formatCurrency(campaign.minimumAmount) : "Yok"}</span>
              </p>
              <p>
                <span className="text-muted">Kapsam: </span>
                <span className="text-dark">
                  {campaign.appliesToAllTours ? "Tüm turlar" : campaign.tours.map((t) => t.name).join(", ") || "Tur seçilmedi"}
                </span>
              </p>
              <p>
                <span className="text-muted">Kod Gerekliliği: </span>
                <span className="text-dark">{campaign.requiresCode ? "Gerekli" : "Gerekmiyor (otomatik)"}</span>
              </p>
              <p>
                <span className="text-muted">Toplam Kullanım: </span>
                <span className="text-dark">
                  {campaign.usageCount}
                  {campaign.usageLimit !== null ? ` / ${campaign.usageLimit}` : ""}
                </span>
              </p>
              <p>
                <span className="text-muted">Müşteri Başına Limit: </span>
                <span className="text-dark">{campaign.perCustomerLimit ?? "Yok"}</span>
              </p>
            </CardContent>
          </Card>

          {campaign.requiresCode ? (
            <Card>
              <CardHeader>
                <CardTitle>İndirim Kodları</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {canManage ? (
                <form onSubmit={handleAddCode} className="flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="newCode" className="mb-1.5 block text-xs font-medium text-dark">
                      Yeni Kod
                    </label>
                    <Input id="newCode" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="YAZ2027" className="w-48" />
                  </div>
                  <Button type="submit" size="sm" disabled={isSavingCode || !newCode.trim()}>
                    <Plus className="h-4 w-4" />
                    Ekle
                  </Button>
                </form>
                ) : null}
                {codeError ? <p className="text-sm text-rose-600">{codeError}</p> : null}

                {campaign.codes.length === 0 ? (
                  <p className="text-sm text-muted">Henüz kod eklenmedi.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Kod</TableHead>
                        <TableHead>Durum</TableHead>
                        <TableHead>Oluşturulma</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {campaign.codes.map((code) => (
                        <TableRow key={code.id}>
                          <TableCell className="font-mono text-dark">{code.code}</TableCell>
                          <TableCell>
                            <Badge variant={code.isActive ? "success" : "neutral"}>{code.isActive ? "Aktif" : "Pasif"}</Badge>
                          </TableCell>
                          <TableCell className="text-muted">{formatDate(code.createdAt)}</TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm" disabled={!canManage} onClick={() => handleToggleCode(code.id, code.isActive)}>
                              {code.isActive ? "Pasifleştir" : "Aktifleştir"}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Kullanım Geçmişi</CardTitle>
            </CardHeader>
            <CardContent>
              {campaign.usageHistory.length === 0 ? (
                <p className="text-sm text-muted">Bu kampanya henüz hiç kullanılmadı.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rezervasyon</TableHead>
                      <TableHead>İndirim Öncesi</TableHead>
                      <TableHead>İndirim</TableHead>
                      <TableHead>İndirim Sonrası</TableHead>
                      <TableHead>Durum</TableHead>
                      <TableHead>Tarih</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaign.usageHistory.map((usage) => (
                      <TableRow key={usage.id}>
                        <TableCell className="font-mono text-xs text-dark">{usage.bookingReference ?? "—"}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(usage.amountBeforeDiscount)}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(usage.discountAmount)}</TableCell>
                        <TableCell className="text-muted">{formatCurrency(usage.amountAfterDiscount)}</TableCell>
                        <TableCell>
                          <Badge variant={usage.status === "applied" ? "success" : "neutral"}>
                            {usage.status === "applied" ? "Geçerli" : "İptal Edildi"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted">{formatDate(usage.usedAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
