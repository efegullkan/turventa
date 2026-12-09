"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, Download, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { BookingsTable } from "@/components/dashboard/bookings-table";
import { NewBookingModal } from "@/components/dashboard/new-booking-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { STATUS_LABELS_TR } from "@/lib/booking-transitions";
import type { BookingListItem, PaginatedBookings } from "@/lib/types";
import type { BookingStatus, CustomerDTO, PaginatedCustomersDTO, TourDTO } from "@turventa/shared";

const PAGE_SIZE = 20;
const STATUS_FILTER_OPTIONS: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "Tüm Durumlar" },
  { value: "pending", label: STATUS_LABELS_TR.pending },
  { value: "confirmed", label: STATUS_LABELS_TR.confirmed },
  { value: "rejected", label: STATUS_LABELS_TR.rejected },
  { value: "cancelled", label: STATUS_LABELS_TR.cancelled },
  { value: "completed", label: STATUS_LABELS_TR.completed },
];

const VALID_STATUSES: BookingStatus[] = ["pending", "confirmed", "rejected", "cancelled", "completed"];

export default function BookingsPage() {
  const { token, can } = useAuthContext();
  const canManage = can("bookings.manage");
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");
  const validInitialStatus =
    initialStatus && VALID_STATUSES.includes(initialStatus as BookingStatus) ? (initialStatus as BookingStatus) : "";
  const initialDepartureId = searchParams.get("departureId") ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BookingStatus | "">(validInitialStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [departureId, setDepartureId] = useState(initialDepartureId);
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PaginatedBookings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tours, setTours] = useState<TourDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Debounce the free-text search so every keystroke doesn't fire a request.
  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(handle);
  }, [searchInput]);

  function buildQuery(extra?: Record<string, string>) {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    if (departureId) params.set("departureId", departureId);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    if (extra) {
      for (const [key, value] of Object.entries(extra)) params.set(key, value);
    }
    return params.toString();
  }

  const loadIdRef = useRef(0);

  useEffect(() => {
    if (!token) return;
    const loadId = ++loadIdRef.current;
    setIsLoading(true);
    setLoadError(null);

    apiClient
      .get<PaginatedBookings>(`/bookings?${buildQuery()}`, token)
      .then((result) => {
        if (loadIdRef.current !== loadId) return; // a newer request already superseded this one
        setData(result);
      })
      .catch((err) => {
        if (loadIdRef.current !== loadId) return;
        setLoadError(err instanceof ApiClientError ? err.message : "Rezervasyonlar yüklenemedi.");
      })
      .finally(() => {
        if (loadIdRef.current === loadId) setIsLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, search, status, dateFrom, dateTo, departureId, page]);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiClient.get<TourDTO[]>("/tours", token),
      apiClient.get<PaginatedCustomersDTO>("/customers?pageSize=500", token),
    ]).then(([toursData, customersData]) => {
      setTours(toursData);
      setCustomers(customersData.items.map((item) => item.customer));
    });
  }, [token]);

  function handleStatusChange(bookingId: string, newStatus: BookingStatus) {
    setData((prev) =>
      prev
        ? { ...prev, items: prev.items.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b)) }
        : prev
    );
  }

  function handleCreated(booking: BookingListItem, newCustomer: CustomerDTO | null) {
    setData((prev) => (prev ? { ...prev, items: [booking, ...prev.items], total: prev.total + 1 } : prev));
    if (newCustomer) {
      setCustomers((prev) => [newCustomer, ...prev]);
    }
  }

  function handleClearFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    setDepartureId("");
    setPage(1);
  }

  async function handleExport() {
    if (!token) return;
    setExportError(null);
    setIsExporting(true);
    try {
      await apiClient.download(`/bookings/export?${buildQuery()}`, token, "rezervasyonlar.csv");
    } catch (err) {
      setExportError(err instanceof ApiClientError ? err.message : "CSV dışa aktarılamadı.");
    } finally {
      setIsExporting(false);
    }
  }

  const hasActiveFilters = Boolean(search || status || dateFrom || dateTo || departureId);
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rezervasyonlar"
        subtitle="Tüm rezervasyonlarınızı tek yerden takip edin ve durumlarını güncelleyin."
        actions={
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleExport} disabled={isExporting}>
              <Download className="h-4 w-4" />
              {isExporting ? "İndiriliyor..." : "CSV İndir"}
            </Button>
            {canManage ? (
              <Button onClick={() => setIsModalOpen(true)} disabled={tours.length === 0}>
                <Plus className="h-4 w-4" />
                Yeni Rezervasyon
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="booking-search" className="mb-1.5 block text-xs font-medium text-dark">
            Ara
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="booking-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Referans, müşteri veya tur adı"
              className="pl-9"
            />
          </div>
        </div>

        <div className="min-w-[160px]">
          <label htmlFor="booking-status-filter" className="mb-1.5 block text-xs font-medium text-dark">
            Durum
          </label>
          <Select
            id="booking-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as BookingStatus | "");
              setPage(1);
            }}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="min-w-[140px]">
          <label htmlFor="booking-date-from" className="mb-1.5 block text-xs font-medium text-dark">
            Başlangıç
          </label>
          <Input
            id="booking-date-from"
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="min-w-[140px]">
          <label htmlFor="booking-date-to" className="mb-1.5 block text-xs font-medium text-dark">
            Bitiş
          </label>
          <Input
            id="booking-date-to"
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
          />
        </div>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleClearFilters}
            className="h-10 shrink-0 px-2 text-sm font-medium text-muted hover:text-dark"
          >
            Filtreleri Temizle
          </button>
        ) : null}
      </div>

      {departureId ? (
        <div className="flex items-center gap-2 rounded-md bg-brand/10 px-3 py-2 text-sm text-brand">
          <span>Takvimden seçilen kalkış tarihine göre filtrelendi</span>
          <button type="button" onClick={() => setDepartureId("")} className="font-medium underline">
            Kaldır
          </button>
        </div>
      ) : null}

      {exportError ? <p className="text-sm text-rose-600">{exportError}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : loadError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError}</div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-5 w-5" />}
          title={hasActiveFilters ? "Sonuç bulunamadı" : "Henüz rezervasyon yok"}
          description={
            hasActiveFilters
              ? "Filtrelerinize uyan bir rezervasyon bulunamadı. Filtreleri değiştirip tekrar deneyin."
              : "Turlarınıza rezervasyon geldikçe burada listelenecek."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Filtreleri Temizle
              </Button>
            ) : canManage && tours.length > 0 ? (
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Yeni Rezervasyon
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <BookingsTable bookings={data.items} onStatusChange={handleStatusChange} />

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted">
              Toplam <span className="font-medium text-dark">{total}</span> rezervasyondan{" "}
              {(data.page - 1) * data.pageSize + 1}–{Math.min(data.page * data.pageSize, total)} arası gösteriliyor
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Önceki
              </Button>
              <span className="text-xs text-muted">
                Sayfa {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Sonraki
              </Button>
            </div>
          </div>
        </>
      )}

      <NewBookingModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tours={tours}
        customers={customers}
        onCreated={handleCreated}
      />
    </div>
  );
}
