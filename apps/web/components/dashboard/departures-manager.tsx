"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarPlus, Pencil, Trash2, XCircle } from "lucide-react";
import type { TourDepartureDTO } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface DeparturesManagerProps {
  tourId: string;
  currency: string;
}

interface DepartureFormState {
  id: string | null; // null = creating a new departure
  startDate: string;
  endDate: string;
  capacity: string;
  adultPrice: string;
  childPrice: string;
  status: "active" | "inactive" | "cancelled";
  meetingPoint: string;
}

const EMPTY_FORM: DepartureFormState = {
  id: null,
  startDate: "",
  endDate: "",
  capacity: "",
  adultPrice: "",
  childPrice: "",
  status: "active",
  meetingPoint: "",
};

export function DeparturesManager({ tourId, currency }: DeparturesManagerProps) {
  const { token } = useAuthContext();
  const [departures, setDepartures] = useState<TourDepartureDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState<DepartureFormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const formSectionRef = useRef<HTMLDivElement>(null);

  const [pendingCancel, setPendingCancel] = useState<TourDepartureDTO | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TourDepartureDTO | null>(null);
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  function loadDepartures() {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<TourDepartureDTO[]>(`/tours/${tourId}/departures`, token)
      .then(setDepartures)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Kalkış tarihleri yüklenemedi."))
      .finally(() => setIsLoading(false));
  }

  useEffect(loadDepartures, [tourId, token]);

  function openNewForm() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setTimeout(() => formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }

  function openEditForm(departure: TourDepartureDTO) {
    setForm({
      id: departure.id,
      startDate: departure.startDate,
      endDate: departure.endDate,
      capacity: String(departure.capacity),
      adultPrice: String(departure.adultPrice),
      childPrice: String(departure.childPrice),
      status: departure.status,
      meetingPoint: departure.meetingPoint ?? "",
    });
    setFormError(null);
    setTimeout(() => formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !form) return;

    setFormError(null);
    setIsSaving(true);

    const payload = {
      startDate: form.startDate,
      endDate: form.endDate,
      capacity: Number(form.capacity),
      adultPrice: Number(form.adultPrice),
      childPrice: Number(form.childPrice),
      status: form.status,
      meetingPoint: form.meetingPoint.trim() || undefined,
    };

    try {
      if (form.id) {
        const updated = await apiClient.patch<TourDepartureDTO>(
          `/tours/${tourId}/departures/${form.id}`,
          payload,
          token
        );
        setDepartures((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      } else {
        const created = await apiClient.post<TourDepartureDTO>(`/tours/${tourId}/departures`, payload, token);
        setDepartures((prev) => [...prev, created].sort((a, b) => a.startDate.localeCompare(b.startDate)));
      }
      setForm(null);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : "Kalkış tarihi kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleStatus(departure: TourDepartureDTO) {
    if (!token || departure.status === "cancelled") return;
    const nextStatus = departure.status === "active" ? "inactive" : "active";
    try {
      const updated = await apiClient.patch<TourDepartureDTO>(
        `/tours/${tourId}/departures/${departure.id}`,
        {
          startDate: departure.startDate,
          endDate: departure.endDate,
          capacity: departure.capacity,
          adultPrice: departure.adultPrice,
          childPrice: departure.childPrice,
          status: nextStatus,
          meetingPoint: departure.meetingPoint ?? undefined,
        },
        token
      );
      setDepartures((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch {
      setLoadError("Durum güncellenemedi, lütfen tekrar deneyin.");
    }
  }

  async function confirmCancel() {
    if (!token || !pendingCancel) return;
    setIsActing(true);
    setActionError(null);
    try {
      const updated = await apiClient.post<TourDepartureDTO>(
        `/tours/${tourId}/departures/${pendingCancel.id}/cancel`,
        undefined,
        token
      );
      setDepartures((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setPendingCancel(null);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Kalkış iptal edilemedi.");
    } finally {
      setIsActing(false);
    }
  }

  async function confirmDelete() {
    if (!token || !pendingDelete) return;
    setIsActing(true);
    setActionError(null);
    try {
      await apiClient.delete(`/tours/${tourId}/departures/${pendingDelete.id}`, token);
      setDepartures((prev) => prev.filter((d) => d.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Kalkış silinemedi.");
    } finally {
      setIsActing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-dark">Kalkış Tarihleri</h3>
          <p className="text-xs text-muted">
            Her kalkış tarihinin kendi kontenjanı ve yetişkin/çocuk fiyatı olur. Müşteriler yalnızca
            buradaki aktif tarihlerden rezervasyon yapabilir.
          </p>
        </div>
        <Button type="button" size="sm" onClick={openNewForm}>
          <CalendarPlus className="h-4 w-4" />
          Tarih Ekle
        </Button>
      </div>

      {loadError ? <p className="text-sm text-rose-600">{loadError}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : departures.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-surface p-4 text-sm text-muted">
          Henüz kalkış tarihi eklenmedi. Müşterilerin rezervasyon yapabilmesi için en az bir tarih
          eklemelisiniz.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tarih</TableHead>
              <TableHead>Kontenjan</TableHead>
              <TableHead>Yetişkin Fiyatı</TableHead>
              <TableHead>Çocuk Fiyatı</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {departures.map((departure) => (
              <TableRow key={departure.id}>
                <TableCell className="whitespace-nowrap text-dark">
                  {formatDate(departure.startDate)} – {formatDate(departure.endDate)}
                </TableCell>
                <TableCell className="text-muted">
                  {departure.bookedCount} / {departure.capacity} dolu
                </TableCell>
                <TableCell className="text-muted">{formatCurrency(departure.adultPrice, currency)}</TableCell>
                <TableCell className="text-muted">{formatCurrency(departure.childPrice, currency)}</TableCell>
                <TableCell>
                  {departure.status === "cancelled" ? (
                    <Badge variant="danger">İptal Edildi</Badge>
                  ) : (
                    <button type="button" onClick={() => handleToggleStatus(departure)}>
                      {departure.status === "active" ? (
                        departure.remainingCapacity <= 0 ? (
                          <Badge variant="warning">Dolu</Badge>
                        ) : (
                          <Badge variant="success">Aktif</Badge>
                        )
                      ) : (
                        <Badge variant="neutral">Pasif</Badge>
                      )}
                    </button>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(departure)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
                      aria-label="Düzenle"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {departure.status !== "cancelled" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setPendingCancel(departure);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-amber-700"
                        aria-label="İptal Et"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                    {departure.bookedCount === 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setPendingDelete(departure);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-rose-600"
                        aria-label="Sil"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {form ? (
        <div ref={formSectionRef} className="rounded-lg border border-border bg-surface p-4">
          <p className="mb-3 text-sm font-semibold text-dark">
            {form.id ? "Kalkış Tarihini Düzenle" : "Yeni Kalkış Tarihi"}
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="departureStartDate" className="mb-1.5 block text-xs font-medium text-dark">
                  Başlangıç Tarihi
                </label>
                <Input
                  id="departureStartDate"
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor="departureEndDate" className="mb-1.5 block text-xs font-medium text-dark">
                  Bitiş Tarihi
                </label>
                <Input
                  id="departureEndDate"
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="departureCapacity" className="mb-1.5 block text-xs font-medium text-dark">
                  Kontenjan
                </label>
                <Input
                  id="departureCapacity"
                  type="number"
                  min={1}
                  required
                  value={form.capacity}
                  onChange={(event) => setForm({ ...form, capacity: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor="departureAdultPrice" className="mb-1.5 block text-xs font-medium text-dark">
                  Yetişkin Fiyatı
                </label>
                <Input
                  id="departureAdultPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.adultPrice}
                  onChange={(event) => setForm({ ...form, adultPrice: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor="departureChildPrice" className="mb-1.5 block text-xs font-medium text-dark">
                  Çocuk Fiyatı
                </label>
                <Input
                  id="departureChildPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.childPrice}
                  onChange={(event) => setForm({ ...form, childPrice: event.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="max-w-[200px]">
                <label htmlFor="departureStatus" className="mb-1.5 block text-xs font-medium text-dark">
                  Durum
                </label>
                <Select
                  id="departureStatus"
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value as "active" | "inactive" | "cancelled" })
                  }
                >
                  <option value="active">Aktif (Satışa Açık)</option>
                  <option value="inactive">Pasif (Taslak)</option>
                  {form.status === "cancelled" ? <option value="cancelled">İptal Edildi</option> : null}
                </Select>
              </div>
              <div>
                <label htmlFor="departureMeetingPoint" className="mb-1.5 block text-xs font-medium text-dark">
                  Kalkış Noktası <span className="font-normal text-muted">(opsiyonel)</span>
                </label>
                <Input
                  id="departureMeetingPoint"
                  value={form.meetingPoint}
                  onChange={(event) => setForm({ ...form, meetingPoint: event.target.value })}
                  placeholder="Örn. Taksim Meydanı, Saat 08:00"
                />
              </div>
            </div>

            {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setForm(null)} disabled={isSaving}>
                Vazgeç
              </Button>
              <Button type="submit" size="sm" disabled={isSaving}>
                {isSaving ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      <Modal
        open={pendingCancel !== null}
        onClose={() => setPendingCancel(null)}
        title="Kalkışı iptal et"
        description={
          pendingCancel
            ? `${formatDate(pendingCancel.startDate)} – ${formatDate(pendingCancel.endDate)} tarihli kalkışı iptal etmek istediğinize emin misiniz? Mevcut rezervasyonlar saklanır, yalnızca yeni rezervasyon alınamaz.`
            : undefined
        }
      >
        {actionError ? <p className="text-sm text-rose-600">{actionError}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingCancel(null)} disabled={isActing}>
            Vazgeç
          </Button>
          <Button onClick={confirmCancel} disabled={isActing} className="bg-amber-600 hover:bg-amber-600/90">
            {isActing ? "İptal ediliyor..." : "Kalkışı İptal Et"}
          </Button>
        </div>
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Kalkışı sil"
        description={
          pendingDelete
            ? `${formatDate(pendingDelete.startDate)} – ${formatDate(pendingDelete.endDate)} tarihli kalkışı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`
            : undefined
        }
      >
        {actionError ? <p className="text-sm text-rose-600">{actionError}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={isActing}>
            Vazgeç
          </Button>
          <Button onClick={confirmDelete} disabled={isActing} className="bg-rose-600 hover:bg-rose-600/90">
            {isActing ? "Siliniyor..." : "Sil"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
