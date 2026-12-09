"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Search } from "lucide-react";
import type { AdminAgencyListItemDTO, PackageDTO, PaginatedDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { formatDate } from "@/lib/utils";
import { SubscriptionBadge, TimeLeft } from "@/components/admin/admin-helpers";

const PAGE_SIZE = 20;

/** One status dropdown covers both the subscription state and "suspended". */
const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "Tüm durumlar" },
  { value: "trial", label: "Deneme" },
  { value: "active", label: "Aktif abonelik" },
  { value: "expired", label: "Süresi dolmuş" },
  { value: "cancelled", label: "İptal edilmiş" },
  { value: "suspended", label: "Askıya alınmış" },
];

export default function AdminAgenciesPage() {
  const { token } = useAdminAuthContext();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [packageId, setPackageId] = useState("");
  const [packages, setPackages] = useState<PackageDTO[]>([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedDTO<AdminAgencyListItemDTO> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Arriving from an overview tile (/admin/acenteler?durum=trial) pre-selects it.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("durum");
    if (preset && STATUS_FILTERS.some((filter) => filter.value === preset)) setStatusFilter(preset);
  }, []);

  useEffect(() => {
    if (!token) return;
    apiClient.get<PackageDTO[]>("/admin/packages", token).then(setPackages).catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter === "suspended") params.set("status", "suspended");
    else if (statusFilter) params.set("subscriptionStatus", statusFilter);
    if (packageId) params.set("packageId", packageId);

    const timeout = setTimeout(() => {
      apiClient
        .get<PaginatedDTO<AdminAgencyListItemDTO>>(`/admin/agencies?${params.toString()}`, token)
        .then((result) => {
          setData(result);
          setError(null);
        })
        .catch((err) => setError(err instanceof ApiClientError ? err.message : "Acenteler yüklenemedi."))
        .finally(() => setIsLoading(false));
    }, 300);

    return () => clearTimeout(timeout);
  }, [token, search, statusFilter, packageId, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Acenteler" subtitle="Tüm acenteler, planları ve kalan süreleri tek yerde." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Acente adı veya e-posta ara..."
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className="sm:w-48"
        >
          {STATUS_FILTERS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </Select>
        <Select
          value={packageId}
          onChange={(event) => {
            setPackageId(event.target.value);
            setPage(1);
          }}
          className="sm:w-48"
        >
          <option value="">Tüm paketler</option>
          {packages.map((pkg) => (
            <option key={pkg.id} value={pkg.id}>
              {pkg.name}
            </option>
          ))}
        </Select>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      {isLoading && !data ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<Building2 className="h-5 w-5" />} title="Acente bulunamadı" />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Acente</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Abonelik</TableHead>
                <TableHead>Kalan süre</TableHead>
                <TableHead>Kayıt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((agency) => (
                <TableRow key={agency.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link href={`/admin/acenteler/${agency.id}`} className="font-medium text-dark hover:text-brand">
                        {agency.name}
                      </Link>
                      {agency.status === "suspended" ? <Badge variant="danger">Askıda</Badge> : null}
                    </div>
                    <p className="text-xs text-muted">{agency.email ?? agency.slug}</p>
                  </TableCell>
                  <TableCell>{agency.packageName ?? <span className="text-muted">—</span>}</TableCell>
                  <TableCell>
                    <SubscriptionBadge status={agency.subscriptionStatus} />
                  </TableCell>
                  <TableCell>
                    <TimeLeft status={agency.subscriptionStatus} endsAt={agency.subscriptionEndsAt} />
                  </TableCell>
                  <TableCell className="text-muted">{formatDate(agency.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">
                Sayfa {page} / {totalPages} · {data.total} acente
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Önceki
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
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
