"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AdminOverviewDTO } from "@turventa/shared";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Building2, ScrollText } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { formatDate } from "@/lib/utils";
import { AUDIT_ACTION_LABELS_TR } from "@/components/admin/audit-labels";

export default function AdminOverviewPage() {
  const { token } = useAdminAuthContext();
  const [data, setData] = useState<AdminOverviewDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<AdminOverviewDTO>("/admin/overview", token)
      .then(setData)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Veriler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  if (isLoading) {
    return <p className="text-sm text-muted">Yükleniyor...</p>;
  }

  if (error || !data) {
    return <p className="text-sm text-rose-600">{error ?? "Veriler yüklenemedi."}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Toplam acente", value: data.totalAgencies, href: "/admin/acenteler" },
          { label: "Deneme sürecinde", value: data.trialAgencies, href: "/admin/acenteler?durum=trial" },
          { label: "Aktif abonelik", value: data.activeSubscriptions, href: "/admin/acenteler?durum=active" },
          { label: "Süresi dolmuş", value: data.expiredSubscriptions, href: "/admin/acenteler?durum=expired", warn: data.expiredSubscriptions > 0 },
        ].map((tile) => (
          <Link key={tile.label} href={tile.href} className="block transition-transform hover:-translate-y-0.5">
            <StatCard label={tile.label} value={String(tile.value)} />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-dark">Son Kayıt Olan Acenteler</h3>
              <Link href="/admin/acenteler" className="text-xs font-medium text-brand hover:underline">
                Tümünü gör
              </Link>
            </div>
            {data.recentAgencies.length === 0 ? (
              <EmptyState
                className="mt-4"
                icon={<Building2 className="h-5 w-5" />}
                title="Henüz acente yok"
              />
            ) : (
              <ul className="mt-4 space-y-3">
                {data.recentAgencies.map((agency) => (
                  <li key={agency.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/acenteler/${agency.id}`}
                        className="block truncate text-sm font-medium text-dark hover:text-brand"
                      >
                        {agency.name}
                      </Link>
                      <p className="text-xs text-muted">{formatDate(agency.createdAt)}</p>
                    </div>
                    <Badge variant={agency.status === "suspended" ? "danger" : "success"}>
                      {agency.status === "suspended" ? "Askıda" : "Aktif"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-dark">Son Sistem Olayları</h3>
              <Link href="/admin/denetim-kayitlari" className="text-xs font-medium text-brand hover:underline">
                Tümünü gör
              </Link>
            </div>
            {data.recentAuditLogs.length === 0 ? (
              <EmptyState className="mt-4" icon={<ScrollText className="h-5 w-5" />} title="Henüz kayıt yok" />
            ) : (
              <ul className="mt-4 space-y-3">
                {data.recentAuditLogs.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="text-dark">
                      <span className="font-medium">{entry.adminName ?? "Sistem"}</span>{" "}
                      {AUDIT_ACTION_LABELS_TR[entry.action] ?? entry.action}
                    </p>
                    <p className="text-xs text-muted">{formatDate(entry.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
