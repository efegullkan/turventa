"use client";

import { useEffect, useRef, useState } from "react";
import type { CustomerDTO, TourDepartureDTO, TourDTO } from "@turventa/shared";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { BookingListItem } from "@/lib/types";

interface NewBookingModalProps {
  open: boolean;
  onClose: () => void;
  tours: TourDTO[];
  customers: CustomerDTO[];
  onCreated: (booking: BookingListItem, newCustomer: CustomerDTO | null) => void;
}

export function NewBookingModal({ open, onClose, tours, customers, onCreated }: NewBookingModalProps) {
  const { token } = useAuthContext();
  const formRef = useRef<HTMLFormElement>(null);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    customers.length > 0 ? "existing" : "new"
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tourId, setTourId] = useState("");
  const [departures, setDepartures] = useState<TourDepartureDTO[]>([]);
  const [isLoadingDepartures, setIsLoadingDepartures] = useState(false);
  const [departureId, setDepartureId] = useState("");
  const [adultCount, setAdultCount] = useState(1);
  const [childCount, setChildCount] = useState(0);

  // Modal stays mounted while hidden, and `customers` can arrive after mount
  // (async fetch) — resync the default mode and clear stale field values
  // each time it's opened.
  useEffect(() => {
    if (open) {
      setCustomerMode(customers.length > 0 ? "existing" : "new");
      setError(null);
      setTourId("");
      setDepartures([]);
      setDepartureId("");
      setAdultCount(1);
      setChildCount(0);
      formRef.current?.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!tourId || !token) {
      setDepartures([]);
      setDepartureId("");
      return;
    }
    setIsLoadingDepartures(true);
    apiClient
      .get<TourDepartureDTO[]>(`/tours/${tourId}/departures`, token)
      .then((list) => {
        const active = list.filter((d) => d.status === "active" && d.remainingCapacity > 0);
        setDepartures(active);
        setDepartureId(active[0]?.id ?? "");
      })
      .catch(() => setDepartures([]))
      .finally(() => setIsLoadingDepartures(false));
  }, [tourId, token]);

  const selectedDeparture = departures.find((d) => d.id === departureId) ?? null;
  const maxForSelected = selectedDeparture ? selectedDeparture.remainingCapacity : 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    if (!departureId) {
      setError("Lütfen bir kalkış tarihi seçin.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    setError(null);
    setIsSaving(true);

    try {
      let customerId = String(formData.get("customerId") ?? "");
      let newCustomer: CustomerDTO | null = null;

      if (customerMode === "new") {
        newCustomer = await apiClient.post<CustomerDTO>(
          "/customers",
          {
            firstName: formData.get("firstName"),
            lastName: formData.get("lastName"),
            email: formData.get("email"),
            phone: formData.get("phone"),
          },
          token
        );
        customerId = newCustomer.id;
      }

      if (!customerId) {
        throw new ApiClientError("Bir müşteri seçin veya yeni müşteri bilgilerini girin.", 422);
      }

      const booking = await apiClient.post<BookingListItem>(
        "/bookings",
        {
          tourId,
          departureId,
          customerId,
          adultCount,
          childCount,
          status: formData.get("status"),
        },
        token
      );

      onCreated(booking, newCustomer);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Rezervasyon oluşturulamadı.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Yeni Rezervasyon"
      description="Telefon veya yüz yüze gelen rezervasyonları buradan oluşturabilirsiniz."
    >
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="tourId" className="mb-1.5 block text-sm font-medium text-dark">
            Tur
          </label>
          <Select
            id="tourId"
            value={tourId}
            onChange={(event) => setTourId(event.target.value)}
            required
          >
            <option value="" disabled>
              Tur seçin
            </option>
            {tours.map((tour) => (
              <option key={tour.id} value={tour.id}>
                {tour.name}
              </option>
            ))}
          </Select>
        </div>

        {tourId ? (
          <div>
            <label htmlFor="departureId" className="mb-1.5 block text-sm font-medium text-dark">
              Kalkış Tarihi
            </label>
            {isLoadingDepartures ? (
              <p className="text-sm text-muted">Yükleniyor...</p>
            ) : departures.length === 0 ? (
              <p className="text-sm text-rose-600">
                Bu tur için müsait kalkış tarihi yok. Önce turun düzenleme sayfasından bir tarih ekleyin.
              </p>
            ) : (
              <>
                <Select
                  id="departureId"
                  value={departureId}
                  onChange={(event) => {
                    setDepartureId(event.target.value);
                    setAdultCount(1);
                    setChildCount(0);
                  }}
                  required
                >
                  {departures.map((departure) => (
                    <option key={departure.id} value={departure.id}>
                      {formatDate(departure.startDate)} – {formatDate(departure.endDate)} ·{" "}
                      {departure.remainingCapacity} kişilik yer
                    </option>
                  ))}
                </Select>
                {selectedDeparture ? (
                  <p className="mt-1.5 text-xs text-muted">
                    Yetişkin {formatCurrency(selectedDeparture.adultPrice)} · Çocuk{" "}
                    {formatCurrency(selectedDeparture.childPrice)}
                  </p>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-sm font-medium text-dark">Müşteri</label>
            <button
              type="button"
              onClick={() => setCustomerMode((mode) => (mode === "existing" ? "new" : "existing"))}
              className="text-xs font-medium text-brand hover:underline"
            >
              {customerMode === "existing" ? "+ Yeni müşteri ekle" : "Mevcut müşteri seç"}
            </button>
          </div>

          {customerMode === "existing" ? (
            <Select name="customerId" required defaultValue="">
              <option value="" disabled>
                Müşteri seçin
              </option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.firstName} {customer.lastName} — {customer.email}
                </option>
              ))}
            </Select>
          ) : (
            <div className="space-y-3 rounded-md border border-border bg-surface p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input name="firstName" placeholder="Ad" required />
                <Input name="lastName" placeholder="Soyad" required />
              </div>
              <Input name="email" type="email" placeholder="E-posta" required />
              <Input name="phone" placeholder="Telefon (opsiyonel)" />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="adultCount" className="mb-1.5 block text-sm font-medium text-dark">
              Yetişkin
            </label>
            <Input
              id="adultCount"
              type="number"
              min={1}
              max={Math.max(1, maxForSelected)}
              value={adultCount}
              onChange={(event) => setAdultCount(Number(event.target.value) || 1)}
              required
              disabled={!selectedDeparture}
            />
          </div>
          <div>
            <label htmlFor="childCount" className="mb-1.5 block text-sm font-medium text-dark">
              Çocuk
            </label>
            <Input
              id="childCount"
              type="number"
              min={0}
              max={Math.max(0, maxForSelected)}
              value={childCount}
              onChange={(event) => setChildCount(Number(event.target.value) || 0)}
              disabled={!selectedDeparture}
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1.5 block text-sm font-medium text-dark">
              Durum
            </label>
            <Select id="status" name="status" defaultValue="confirmed">
              <option value="pending">Bekliyor</option>
              <option value="confirmed">Onaylandı</option>
              <option value="completed">Tamamlandı</option>
              <option value="cancelled">İptal</option>
            </Select>
          </div>
        </div>
        {selectedDeparture && adultCount + childCount > maxForSelected ? (
          <p className="text-xs text-rose-600">
            Seçilen tarihte en fazla {maxForSelected} kişilik yer var.
          </p>
        ) : null}

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Vazgeç
          </Button>
          <Button
            type="submit"
            disabled={isSaving || !departureId || adultCount + childCount > maxForSelected}
          >
            {isSaving ? "Kaydediliyor..." : "Rezervasyon Oluştur"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
