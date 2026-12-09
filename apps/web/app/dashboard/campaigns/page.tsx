"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Tag } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LimitNudge } from "@/components/billing/upgrade-nudges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CampaignDTO, CampaignEffectiveStatus } from "@turventa/shared";

const STATUS_LABELS: Record<CampaignEffectiveStatus, string> = {
  draft: "Taslak",
  scheduled: "Zamanı Gelmedi",
  active: "Aktif",
  expired: "Süresi Doldu",
  paused: "Durduruldu",
  archived: "Arşivlendi",
};

const STATUS_VARIANTS: Record<CampaignEffectiveStatus, "success" | "warning" | "neutral" | "default" | "danger"> = {
  draft: "neutral",
  scheduled: "warning",
  active: "success",
  expired: "neutral",
  paused: "warning",
  archived: "neutral",
};

export default function CampaignsPage() {
  const { token, can } = useAuthContext();
  const canManage = can("campaigns.manage");
  const [campaigns, setCampaigns] = useState<CampaignDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<CampaignDTO[]>("/campaigns", token)
      .then(setCampaigns)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Kampanyalar yüklenemedi."))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token]);

  async function handleStatusChange(campaignId: string, status: string) {
    if (!token) return;
    setActionError(null);
    try {
      const updated = await apiClient.post<CampaignDTO>(`/campaigns/${campaignId}/status`, { status }, token);
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? updated : c)));
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Durum güncellenemedi.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kampanyalar"
        subtitle="İndirim kampanyalarınızı oluşturun, yönetin ve performanslarını takip edin."
        actions={
          canManage ? (
            <Link href="/dashboard/campaigns/new">
              <Button>
                <Plus className="h-4 w-4" />
                Yeni Kampanya
              </Button>
            </Link>
          ) : undefined
        }
      />

      <LimitNudge kind="campaigns" />

      {actionError ? <p className="text-sm text-rose-600">{actionError}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : loadError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError}</div>
      ) : campaigns.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-5 w-5" />}
          title="Henüz kampanya yok"
          description="İlk indirim kampanyanızı oluşturarak müşterilerinize özel teklifler sunun."
          action={
            canManage ? (
              <Link href="/dashboard/campaigns/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Yeni Kampanya
                </Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kampanya</TableHead>
              <TableHead>İndirim</TableHead>
              <TableHead>Tarih Aralığı</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead>Tur</TableHead>
              <TableHead>Kullanım</TableHead>
              <TableHead>Rezervasyon</TableHead>
              <TableHead>Verilen İndirim</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell className="font-medium text-dark">
                  <Link href={`/dashboard/campaigns/${campaign.id}`} className="text-brand hover:underline">
                    {campaign.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted">
                  {campaign.discountType === "percentage" ? `%${campaign.discountValue}` : formatCurrency(campaign.discountValue)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted">
                  {formatDate(campaign.startAt)} – {formatDate(campaign.endAt)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANTS[campaign.effectiveStatus]}>{STATUS_LABELS[campaign.effectiveStatus]}</Badge>
                </TableCell>
                <TableCell className="text-muted">{campaign.appliesToAllTours ? "Tümü" : campaign.tourCount}</TableCell>
                <TableCell className="text-muted">
                  {campaign.usageCount}
                  {campaign.usageLimit !== null ? ` / ${campaign.usageLimit}` : ""}
                </TableCell>
                <TableCell className="text-muted">{campaign.attributedBookingCount}</TableCell>
                <TableCell className="text-muted">{formatCurrency(campaign.totalDiscountGiven)}</TableCell>
                <TableCell>
                  <Select
                    value={campaign.status}
                    onChange={(e) => handleStatusChange(campaign.id, e.target.value)}
                    disabled={!canManage}
                    className="h-8 text-xs"
                  >
                    <option value="draft">Taslak</option>
                    <option value="active">Aktif</option>
                    <option value="paused">Durdur</option>
                    <option value="archived">Arşivle</option>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
