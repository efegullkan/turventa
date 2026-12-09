"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Map as MapIcon, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LimitNudge } from "@/components/billing/upgrade-nudges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TourStatusBadge } from "@/components/dashboard/tour-status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { formatCurrency, formatDate } from "@/lib/utils";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import type { TourDTO, TourStatus } from "@turventa/shared";

const STATUS_FILTER_OPTIONS: { value: TourStatus | ""; label: string }[] = [
  { value: "", label: "Tüm Durumlar" },
  { value: "published", label: "Yayımlanmış" },
  { value: "draft", label: "Taslak" },
  { value: "inactive", label: "Pasif" },
];

export default function ToursPage() {
  const { token, agency, can } = useAuthContext();
  const canManage = can("tours.manage");
  const [tours, setTours] = useState<TourDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<TourDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TourStatus | "">("");

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<TourDTO[]>("/tours", token)
      .then(setTours)
      .finally(() => setIsLoading(false));
  }, [token]);

  async function confirmDelete() {
    if (!token || !pendingDelete) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await apiClient.delete(`/tours/${pendingDelete.id}`, token);
      setTours((prev) => prev.filter((tour) => tour.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : "Tur silinemedi.");
    } finally {
      setIsDeleting(false);
    }
  }

  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return tours.filter((tour) => {
      const matchesSearch =
        !normalized ||
        tour.name.toLowerCase().includes(normalized) ||
        tour.location.toLowerCase().includes(normalized);
      const matchesStatus = !status || tour.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [tours, search, status]);

  const hasActiveFilters = Boolean(search || status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Turlar"
        subtitle="Acentenizin yayınladığı ve taslak haldeki tüm turları yönetin."
        actions={
          canManage ? (
            <Link href="/dashboard/tours/new">
              <Button>
                <Plus className="h-4 w-4" />
                Yeni Tur
              </Button>
            </Link>
          ) : undefined
        }
      />

      <LimitNudge kind="tours" />

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : tours.length === 0 ? (
        <EmptyState
          icon={<MapIcon className="h-5 w-5" />}
          title="Henüz tur eklenmedi"
          description={canManage ? "İlk turunuzu oluşturarak satışa başlayın." : "Henüz yayınlanmış veya taslak bir tur yok."}
          action={
            canManage ? (
              <Link href="/dashboard/tours/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Yeni Tur
                </Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-white p-4 sm:flex-row sm:items-end">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="tour-search" className="mb-1.5 block text-xs font-medium text-dark">
                Ara
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  id="tour-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tur adı veya lokasyon"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="min-w-[160px]">
              <label htmlFor="tour-status-filter" className="mb-1.5 block text-xs font-medium text-dark">
                Durum
              </label>
              <Select
                id="tour-status-filter"
                value={status}
                onChange={(event) => setStatus(event.target.value as TourStatus | "")}
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                }}
                className="h-10 shrink-0 px-2 text-sm font-medium text-muted hover:text-dark"
              >
                Filtreleri Temizle
              </button>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="Sonuç bulunamadı"
              description="Filtrelerinize uyan bir tur bulunamadı. Filtreleri değiştirip tekrar deneyin."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setStatus("");
                  }}
                >
                  Filtreleri Temizle
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tur</TableHead>
                  <TableHead>Lokasyon</TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Fiyat</TableHead>
                  <TableHead>Kapasite</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead className="text-right">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((tour) => (
                  <TableRow key={tour.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={canManage ? `/dashboard/tours/${tour.id}/edit` : "/dashboard/tours"}
                        className="flex items-center gap-3"
                      >
                        <span className="h-10 w-14 shrink-0 overflow-hidden rounded-md bg-surface">
                          {tour.coverImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={tour.coverImageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-muted">
                              <MapIcon className="h-4 w-4" />
                            </span>
                          )}
                        </span>
                        <span className="hover:underline">{tour.name}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted">{tour.location}</TableCell>
                    <TableCell className="text-muted">{formatDate(tour.startDate)}</TableCell>
                    <TableCell>{formatCurrency(tour.pricePerPerson, tour.currency)}</TableCell>
                    <TableCell className="text-muted">{tour.capacity}</TableCell>
                    <TableCell>
                      <TourStatusBadge status={tour.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {tour.status === "published" && agency ? (
                          <a
                            href={`/agency/${agency.slug}/turlar/${tour.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Turu önizle"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        ) : null}
                        {canManage ? (
                          <>
                            <Link
                              href={`/dashboard/tours/${tour.id}/edit`}
                              aria-label="Turu düzenle"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              aria-label="Turu sil"
                              onClick={() => {
                                setDeleteError(null);
                                setPendingDelete(tour);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Turu sil"
        description={
          pendingDelete
            ? `"${pendingDelete.name}" turunu silmek istediğinize emin misiniz? Bu işlem bu tura ait rezervasyonları da silecektir.`
            : undefined
        }
      >
        <div className="space-y-4">
          {deleteError ? <p className="text-sm text-rose-600">{deleteError}</p> : null}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={isDeleting}>
              Vazgeç
            </Button>
            <Button onClick={confirmDelete} disabled={isDeleting} className="bg-rose-600 hover:bg-rose-600/90">
              {isDeleting ? "Siliniyor..." : "Sil"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
