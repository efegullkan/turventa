"use client";

import { useEffect, useState } from "react";
import type { AuditLogDTO, PaginatedDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ScrollText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { formatDate } from "@/lib/utils";
import { AUDIT_ACTION_LABELS_TR } from "@/components/admin/audit-labels";

const PAGE_SIZE = 25;

export default function AdminAuditLogsPage() {
  const { token } = useAdminAuthContext();
  const [targetType, setTargetType] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedDTO<AuditLogDTO> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (targetType) params.set("targetType", targetType);

    apiClient
      .get<PaginatedDTO<AuditLogDTO>>(`/admin/audit-logs?${params.toString()}`, token)
      .then(setData)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Kayıtlar yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, targetType, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Denetim Kayıtları" subtitle="Platform yöneticilerinin kritik işlemlerinin kaydı." />

      <Select
        value={targetType}
        onChange={(event) => {
          setTargetType(event.target.value);
          setPage(1);
        }}
        className="sm:w-56"
      >
        <option value="">Tüm Kayıtlar</option>
        <option value="agency">Acente İşlemleri</option>
        <option value="package">Paket İşlemleri</option>
        <option value="subscription">Abonelik İşlemleri</option>
      </Select>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<ScrollText className="h-5 w-5" />} title="Kayıt bulunamadı" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Yönetici</TableHead>
                <TableHead>İşlem</TableHead>
                <TableHead>Neden</TableHead>
                <TableHead>Tarih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium text-dark">{entry.adminName ?? "Sistem"}</TableCell>
                  <TableCell>{AUDIT_ACTION_LABELS_TR[entry.action] ?? entry.action}</TableCell>
                  <TableCell className="max-w-xs truncate text-muted">{entry.reason ?? "—"}</TableCell>
                  <TableCell className="text-muted">{formatDate(entry.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">
                Sayfa {page} / {totalPages} · {data.total} kayıt
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Önceki
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sonraki
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
