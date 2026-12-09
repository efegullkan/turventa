"use client";

import { useState } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

export interface StagedDeparture {
  startDate: string;
  endDate: string;
  capacity: string;
  adultPrice: string;
  childPrice: string;
  meetingPoint: string;
}

const EMPTY_DRAFT: StagedDeparture = {
  startDate: "",
  endDate: "",
  capacity: "",
  adultPrice: "",
  childPrice: "",
  meetingPoint: "",
};

interface DeparturesStagerProps {
  departures: StagedDeparture[];
  onChange: (departures: StagedDeparture[]) => void;
}

/** Lets an agency add bookable departure dates while still creating the
 * tour — unlike DeparturesManager (edit page only), nothing here hits the
 * API: departures just accumulate in local state and the page that renders
 * this is responsible for POSTing each one to /tours/:id/departures right
 * after the tour itself is created. */
export function DeparturesStager({ departures, onChange }: DeparturesStagerProps) {
  const [draft, setDraft] = useState<StagedDeparture>(EMPTY_DRAFT);
  const [showForm, setShowForm] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  function addDraft() {
    setDraftError(null);
    if (!draft.startDate || !draft.endDate || !draft.capacity || !draft.adultPrice || !draft.childPrice) {
      setDraftError("Tarih, kontenjan ve fiyat alanları zorunludur.");
      return;
    }
    if (draft.endDate < draft.startDate) {
      setDraftError("Bitiş tarihi başlangıçtan önce olamaz.");
      return;
    }
    onChange([...departures, draft]);
    setDraft(EMPTY_DRAFT);
    setShowForm(false);
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        Her kalkış tarihinin kendi kontenjanı ve yetişkin/çocuk fiyatı olur. Burada eklediğiniz tarihler,
        turu kaydettiğinizde otomatik oluşturulur — isterseniz bu adımı atlayıp tarihleri daha sonra
        turu düzenleme sayfasından da ekleyebilirsiniz.
      </p>

      {departures.length > 0 ? (
        <ul className="space-y-2">
          {departures.map((departure, index) => (
            <li
              key={index}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-dark">
                  {formatDate(departure.startDate)} – {formatDate(departure.endDate)}
                </p>
                <p className="truncate text-xs text-muted">
                  {departure.capacity} kişi · Yetişkin {departure.adultPrice} · Çocuk {departure.childPrice}
                  {departure.meetingPoint ? ` · ${departure.meetingPoint}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChange(departures.filter((_, i) => i !== index))}
                aria-label="Kaldır"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-white hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {showForm ? (
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-dark">Başlangıç Tarihi</label>
              <Input
                type="date"
                value={draft.startDate}
                onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-dark">Bitiş Tarihi</label>
              <Input
                type="date"
                value={draft.endDate}
                onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
              />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-dark">Kontenjan</label>
              <Input
                type="number"
                min={1}
                value={draft.capacity}
                onChange={(event) => setDraft({ ...draft, capacity: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-dark">Yetişkin Fiyatı</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={draft.adultPrice}
                onChange={(event) => setDraft({ ...draft, adultPrice: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-dark">Çocuk Fiyatı</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={draft.childPrice}
                onChange={(event) => setDraft({ ...draft, childPrice: event.target.value })}
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="mb-1.5 block text-xs font-medium text-dark">
              Kalkış Noktası <span className="font-normal text-muted">(opsiyonel)</span>
            </label>
            <Input
              value={draft.meetingPoint}
              onChange={(event) => setDraft({ ...draft, meetingPoint: event.target.value })}
              placeholder="Örn. Taksim Meydanı, Saat 08:00"
            />
          </div>

          {draftError ? <p className="mt-3 text-sm text-rose-600">{draftError}</p> : null}

          <div className="mt-3 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowForm(false);
                setDraft(EMPTY_DRAFT);
                setDraftError(null);
              }}
            >
              Vazgeç
            </Button>
            <Button type="button" size="sm" onClick={addDraft}>
              Ekle
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(true)}>
          <CalendarPlus className="h-4 w-4" />
          Kalkış Tarihi Ekle
        </Button>
      )}
    </div>
  );
}
