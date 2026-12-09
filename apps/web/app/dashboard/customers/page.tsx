"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarClock, Plus, Search, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import type { CustomerDTO, CustomerListItemDTO, CustomerSegment, DuplicateMatchDTO } from "@turventa/shared";

const PAGE_SIZE = 20;

const SEGMENT_OPTIONS: { value: CustomerSegment; label: string }[] = [
  { value: "all", label: "Tüm Müşteriler" },
  { value: "never_booked", label: "Hiç Rezervasyon Yapmamış" },
  { value: "has_booked", label: "En Az Bir Rezervasyon Yapmış" },
  { value: "repeat", label: "Tekrar Rezervasyon Yapmış" },
  { value: "recent", label: "Son 90 Günde Aktif" },
  { value: "dormant", label: "180+ Gündür Pasif" },
];

export default function CustomersPage() {
  const { token, can } = useAuthContext();
  const canManage = can("customers.manage");
  const [items, setItems] = useState<CustomerListItemDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<CustomerSegment>("all");
  const [segmentCounts, setSegmentCounts] = useState<Record<CustomerSegment, number> | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatchDTO[]>([]);
  const duplicateCheckRef = useRef(0);

  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    if (!token) return;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (segment !== "all") params.set("segment", segment);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));

    setIsLoading(true);
    setLoadError(null);
    apiClient
      .get<{ items: CustomerListItemDTO[]; total: number }>(`/customers?${params.toString()}`, token)
      .then((result) => {
        setItems(result.items);
        setTotal(result.total);
      })
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Müşteriler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, search, segment, page]);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<Record<CustomerSegment, number>>("/customers/segments", token)
      .then(setSegmentCounts)
      .catch(() => undefined);
  }, [token, items.length]);

  function checkDuplicates(email: string, phone: string) {
    if (!token || (!email.trim() && !phone.trim())) {
      setDuplicateMatches([]);
      return;
    }
    const callId = ++duplicateCheckRef.current;
    const params = new URLSearchParams();
    if (email.trim()) params.set("email", email.trim());
    if (phone.trim()) params.set("phone", phone.trim());
    apiClient
      .get<DuplicateMatchDTO[]>(`/customers/check-duplicate?${params.toString()}`, token)
      .then((matches) => {
        if (duplicateCheckRef.current === callId) setDuplicateMatches(matches);
      })
      .catch(() => undefined);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    const formData = new FormData(event.currentTarget);
    const tags = String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      city: formData.get("city") || undefined,
      tags,
    };

    setError(null);
    setIsSaving(true);

    apiClient
      .post<CustomerDTO>("/customers", payload, token)
      .then(() => {
        setIsModalOpen(false);
        setDuplicateMatches([]);
        setPage(1);
        setSearch("");
        setSearchInput("");
        setSegment("all");
      })
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : "Müşteri eklenemedi.");
      })
      .finally(() => setIsSaving(false));
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasActiveFilters = Boolean(search || segment !== "all");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Müşteriler"
        subtitle="Acentenizin tüm müşteri kayıtlarını buradan yönetin."
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setError(null);
                setDuplicateMatches([]);
                setIsModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Yeni Müşteri
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        {SEGMENT_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              setSegment(opt.value);
              setPage(1);
            }}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              segment === opt.value
                ? "border-transparent bg-brand text-white"
                : "border-border bg-white text-muted hover:bg-surface"
            )}
          >
            {opt.label}
            {segmentCounts ? <span className="ml-1.5 text-xs opacity-75">{segmentCounts[opt.value]}</span> : null}
          </button>
        ))}
      </div>

      <div className="min-w-[220px] max-w-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Ad, e-posta veya telefon ara"
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : loadError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{loadError}</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={hasActiveFilters ? "Sonuç bulunamadı" : "Henüz müşteri yok"}
          description={
            hasActiveFilters
              ? "Filtrelerinize uyan bir müşteri bulunamadı."
              : "Rezervasyon geldikçe müşterileriniz burada listelenecek."
          }
          action={
            canManage && !hasActiveFilters ? (
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Yeni Müşteri
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ad Soyad</TableHead>
                <TableHead>İletişim</TableHead>
                <TableHead>Rezervasyon</TableHead>
                <TableHead>Gerçekleşen Harcama</TableHead>
                <TableHead>Son Rezervasyon</TableHead>
                <TableHead>Sonraki Takip</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(({ customer, stats, nextFollowUpAt }) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">
                    <Link href={`/dashboard/customers/${customer.id}`} className="text-brand hover:underline">
                      {customer.firstName} {customer.lastName}
                    </Link>
                    {customer.tags.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {customer.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="neutral">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-muted">
                    <p>{customer.email}</p>
                    <p>{customer.phone ?? "—"}</p>
                  </TableCell>
                  <TableCell className="text-muted">{stats.bookingCount}</TableCell>
                  <TableCell className="text-muted">{formatCurrency(stats.totalSpent)}</TableCell>
                  <TableCell className="text-muted">
                    {stats.lastBookingAt ? formatDate(stats.lastBookingAt) : "—"}
                  </TableCell>
                  <TableCell className="text-muted">
                    {nextFollowUpAt ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {formatDate(nextFollowUpAt)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted">
              Toplam <span className="font-medium text-dark">{total}</span> müşteriden{" "}
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} arası gösteriliyor
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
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

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Yeni Müşteri"
        description="Telefon veya yüz yüze gelen müşterilerinizi buradan kaydedebilirsiniz."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-dark">
                Ad
              </label>
              <Input id="firstName" name="firstName" required />
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-dark">
                Soyad
              </label>
              <Input id="lastName" name="lastName" required />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-dark">
              E-posta
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              onBlur={(event) => checkDuplicates(event.target.value, (document.getElementById("phone") as HTMLInputElement)?.value ?? "")}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-dark">
                Telefon
              </label>
              <Input
                id="phone"
                name="phone"
                placeholder="0532 000 00 00"
                onBlur={(event) => checkDuplicates((document.getElementById("email") as HTMLInputElement)?.value ?? "", event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="city" className="mb-1.5 block text-sm font-medium text-dark">
                Şehir <span className="font-normal text-muted">(opsiyonel)</span>
              </label>
              <Input id="city" name="city" />
            </div>
          </div>
          <div>
            <label htmlFor="tags" className="mb-1.5 block text-sm font-medium text-dark">
              Etiketler <span className="font-normal text-muted">(virgülle ayırın, opsiyonel)</span>
            </label>
            <Input id="tags" name="tags" placeholder="vip, yaz-turu" />
          </div>

          {duplicateMatches.length > 0 ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <p className="font-medium">Benzer bir müşteri zaten kayıtlı olabilir:</p>
              <ul className="mt-1 list-inside list-disc">
                {duplicateMatches.map((m) => (
                  <li key={m.id}>
                    {m.firstName} {m.lastName} ({m.matchedOn === "email" ? "aynı e-posta" : "aynı telefon"})
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs">Farklı bir kişiyse devam edebilirsiniz — otomatik birleştirme yapılmaz.</p>
            </div>
          ) : null}

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
