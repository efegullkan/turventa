"use client";

import { useEffect, useState } from "react";
import { CalendarRange, FileText, ImagePlus, Images, ListChecks, Plus, Wallet, X } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ItineraryBuilder } from "@/components/dashboard/itinerary-builder";
import { DeparturesStager, type StagedDeparture } from "@/components/dashboard/departures-stager";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { TourCategoryDTO, TourStatus } from "@turventa/shared";

const currencies = ["TRY", "USD", "EUR"];

const SECTIONS = [
  { id: "tour-form-basics", label: "Genel Bilgiler", icon: FileText, color: "text-sky-600" },
  { id: "tour-form-pricing", label: "Fiyat & Tarihler", icon: Wallet, color: "text-emerald-600" },
  { id: "tour-form-itinerary", label: "Program", icon: CalendarRange, color: "text-violet-600" },
  { id: "tour-form-details", label: "Detaylar", icon: ListChecks, color: "text-amber-600" },
  { id: "tour-form-media", label: "Medya", icon: Images, color: "text-rose-600" },
] as const;

const SECTION_ICON_BG: Record<string, string> = {
  "text-sky-600": "bg-sky-50",
  "text-emerald-600": "bg-emerald-50",
  "text-violet-600": "bg-violet-50",
  "text-amber-600": "bg-amber-50",
  "text-rose-600": "bg-rose-50",
};

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SectionNav() {
  return (
    <div className="sticky top-16 z-20 -mx-4 mb-2 flex gap-1 overflow-x-auto border-b border-border bg-surface/95 px-4 py-1.5 backdrop-blur sm:-mx-6 sm:px-6">
      {SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <button
            key={section.id}
            type="button"
            onClick={() => scrollToSection(section.id)}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-dark/70 transition-colors hover:bg-white hover:text-dark"
          >
            <Icon className={cn("h-3.5 w-3.5", section.color)} />
            {section.label}
          </button>
        );
      })}
    </div>
  );
}

function SectionHeading({ section, label }: { section: (typeof SECTIONS)[number]; label?: string }) {
  const Icon = section.icon;
  return (
    <CardTitle className="flex items-center gap-2.5 text-base font-semibold text-dark">
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", SECTION_ICON_BG[section.color])}>
        <Icon className={cn("h-4 w-4", section.color)} />
      </span>
      {label ?? section.label}
    </CardTitle>
  );
}

export interface TourFormValues {
  name: string;
  shortDescription: string;
  description: string;
  location: string;
  categoryId: string;
  price: string;
  currency: string;
  durationDays: string;
  durationNights: string;
  capacity: string;
  startDate: string;
  endDate: string;
  included: string;
  excluded: string;
  itinerary: string;
  importantInfo: string;
  coverImageUrl: string | null;
  galleryImages: string[];
}

interface TourFormProps {
  defaultValues?: Partial<TourFormValues>;
  isSaving: boolean;
  error: string | null;
  token: string | null;
  onSave: (formEl: HTMLFormElement, status: TourStatus, stagedDepartures: StagedDeparture[]) => void;
  submitLabel?: string;
  publishLabel?: string;
  /** Only passed on the edit page — lets an existing tour be taken offline
   * without deleting it. A brand-new tour has no "inactive" state yet. */
  currentStatus?: TourStatus;
  /** Only true on the "Yeni Tur" page — lets the agency add bookable
   * departure dates while creating the tour, instead of only afterward from
   * the edit page's DeparturesManager. */
  showDeparturesStager?: boolean;
}

/** Shared form used by both the "Yeni Tur" and "Turu Düzenle" pages. A
 * sticky section nav lets the agency jump straight to a part of the form
 * instead of scrolling through one long page — every section stays mounted
 * and visible-on-demand rather than hidden, so native required-field
 * validation keeps working exactly as a single long form would. */
export function TourForm({
  defaultValues,
  isSaving,
  error,
  token,
  onSave,
  submitLabel = "Kaydet",
  publishLabel = "Kaydet ve Yayınla",
  currentStatus,
  showDeparturesStager = false,
}: TourFormProps) {
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(defaultValues?.coverImageUrl ?? null);
  const [galleryImages, setGalleryImages] = useState<string[]>(defaultValues?.galleryImages ?? []);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [categories, setCategories] = useState<TourCategoryDTO[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [stagedDepartures, setStagedDepartures] = useState<StagedDeparture[]>([]);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<TourCategoryDTO[]>("/tour-categories", token)
      .then(setCategories)
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));
  }, [token]);

  async function handleCoverChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;

    setUploadError(null);
    setIsUploadingCover(true);
    try {
      const url = await apiClient.upload(file, token);
      setCoverImageUrl(url);
    } catch (err) {
      setUploadError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploadingCover(false);
    }
  }

  async function handleGalleryChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0 || !token) return;

    setUploadError(null);
    setIsUploadingGallery(true);
    try {
      const urls = await Promise.all(files.map((file) => apiClient.upload(file, token)));
      setGalleryImages((prev) => [...prev, ...urls]);
    } catch (err) {
      setUploadError(err instanceof ApiClientError ? err.message : "Görseller yüklenemedi.");
    } finally {
      setIsUploadingGallery(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(event.currentTarget, "draft", stagedDepartures);
      }}
      className="space-y-5"
    >
      <SectionNav />

      <Card id="tour-form-basics" className="scroll-mt-28">
        <CardHeader>
          <SectionHeading section={SECTIONS[0]} />
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-dark">
              Tur Adı
            </label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={defaultValues?.name}
              placeholder="Örn. Kapadokya Balon Turu"
            />
          </div>

          <div>
            <label htmlFor="shortDescription" className="mb-1.5 block text-sm font-medium text-dark">
              Kısa Açıklama
            </label>
            <Input
              id="shortDescription"
              name="shortDescription"
              required
              defaultValue={defaultValues?.shortDescription}
              placeholder="Tur listesinde görünecek kısa özet"
            />
          </div>

          <div>
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-dark">
              Detaylı Açıklama
            </label>
            <Textarea
              id="description"
              name="description"
              required
              defaultValue={defaultValues?.description}
              placeholder="Tur detaylarını, programını ve dahil olan hizmetleri açıklayın"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="location" className="mb-1.5 block text-sm font-medium text-dark">
                Lokasyon
              </label>
              <Input
                id="location"
                name="location"
                required
                defaultValue={defaultValues?.location}
                placeholder="Örn. Nevşehir"
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="categoryId" className="block text-sm font-medium text-dark">
                  Kategori
                </label>
                <Link href="/dashboard/kategoriler" target="_blank" className="text-xs font-medium text-brand hover:underline">
                  Kategorileri yönet
                </Link>
              </div>
              <Select
                id="categoryId"
                name="categoryId"
                required
                disabled={categoriesLoading}
                defaultValue={defaultValues?.categoryId ?? ""}
              >
                <option value="" disabled>
                  {categoriesLoading ? "Yükleniyor..." : "Kategori seçin"}
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card id="tour-form-pricing" className="scroll-mt-28">
        <CardHeader>
          <SectionHeading section={SECTIONS[1]} label="Fiyat, Kapasite ve Tarihler" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="price" className="mb-1.5 block text-sm font-medium text-dark">
                Kişi Başı Fiyat
              </label>
              <div className="flex gap-2">
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  defaultValue={defaultValues?.price}
                  placeholder="0.00"
                  className="flex-1"
                />
                <Select id="currency" name="currency" defaultValue={defaultValues?.currency ?? "TRY"} className="w-24">
                  {currencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-dark">Süre</label>
              <div className="flex items-center gap-2">
                <Input
                  id="durationDays"
                  name="durationDays"
                  type="number"
                  min={1}
                  required
                  defaultValue={defaultValues?.durationDays}
                  placeholder="3"
                  aria-label="Gün sayısı"
                  className="flex-1"
                />
                <span className="shrink-0 text-xs text-muted">Gün</span>
                <Input
                  id="durationNights"
                  name="durationNights"
                  type="number"
                  min={0}
                  required
                  defaultValue={defaultValues?.durationNights}
                  placeholder="2"
                  aria-label="Gece sayısı"
                  className="flex-1"
                />
                <span className="shrink-0 text-xs text-muted">Gece</span>
              </div>
            </div>
            <div>
              <label htmlFor="capacity" className="mb-1.5 block text-sm font-medium text-dark">
                Kapasite
              </label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                required
                defaultValue={defaultValues?.capacity}
                placeholder="20"
              />
            </div>
            <div>
              <label htmlFor="startDate" className="mb-1.5 block text-sm font-medium text-dark">
                Başlangıç Tarihi
              </label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                required
                defaultValue={defaultValues?.startDate}
              />
            </div>
            <div>
              <label htmlFor="endDate" className="mb-1.5 block text-sm font-medium text-dark">
                Bitiş Tarihi
              </label>
              <Input id="endDate" name="endDate" type="date" required defaultValue={defaultValues?.endDate} />
            </div>
          </div>
        </CardContent>
      </Card>

      {showDeparturesStager ? (
        <Card id="tour-form-departures" className="scroll-mt-28">
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 text-base font-semibold text-dark">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50">
                <CalendarRange className="h-4 w-4 text-sky-600" />
              </span>
              Kalkış Tarihleri <span className="font-normal text-muted">(opsiyonel)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DeparturesStager departures={stagedDepartures} onChange={setStagedDepartures} />
          </CardContent>
        </Card>
      ) : null}

      <Card id="tour-form-itinerary" className="scroll-mt-28">
        <CardHeader>
          <SectionHeading section={SECTIONS[2]} label="Tur Programı" />
          <p className="text-xs text-muted">
            Tur detay sayfasında müşterilerinize gün gün gösterilir. Birden fazla günü tek blokta
            birleştirebilirsiniz (örn. 3–5. Gün: Serbest Zaman).
          </p>
        </CardHeader>
        <CardContent>
          <ItineraryBuilder name="itinerary" defaultValue={defaultValues?.itinerary} />
        </CardContent>
      </Card>

      <Card id="tour-form-details" className="scroll-mt-28">
        <CardHeader>
          <SectionHeading section={SECTIONS[3]} label="Dahil / Hariç ve Önemli Bilgiler" />
          <p className="text-xs text-muted">
            Bu bilgiler tur detay sayfasında müşterilerinize gösterilir. Her satırı ayrı bir madde olarak
            yazabilirsiniz.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="included" className="mb-1.5 block text-sm font-medium text-dark">
                Dahil Olanlar
              </label>
              <Textarea
                id="included"
                name="included"
                rows={4}
                defaultValue={defaultValues?.included}
                placeholder={"Konaklama\nTransfer\nRehberlik"}
              />
            </div>
            <div>
              <label htmlFor="excluded" className="mb-1.5 block text-sm font-medium text-dark">
                Hariç Olanlar
              </label>
              <Textarea
                id="excluded"
                name="excluded"
                rows={4}
                defaultValue={defaultValues?.excluded}
                placeholder={"Uçak bileti\nKişisel harcamalar"}
              />
            </div>
          </div>
          <div>
            <label htmlFor="importantInfo" className="mb-1.5 block text-sm font-medium text-dark">
              Önemli Bilgiler
            </label>
            <Textarea
              id="importantInfo"
              name="importantInfo"
              rows={3}
              defaultValue={defaultValues?.importantInfo}
              placeholder="Katılım şartları, iptal koşulları, yaş sınırı vb."
            />
          </div>
        </CardContent>
      </Card>

      <Card id="tour-form-media" className="scroll-mt-28">
        <CardHeader>
          <SectionHeading section={SECTIONS[4]} />
        </CardHeader>
        <CardContent className="space-y-6">
          <input type="hidden" name="coverImageUrl" value={coverImageUrl ?? ""} />
          <input type="hidden" name="galleryImages" value={JSON.stringify(galleryImages)} />

          <div>
            <p className="mb-2 text-sm font-medium text-dark">Kapak Görseli</p>
            {coverImageUrl ? (
              <div className="relative w-full max-w-sm overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImageUrl} alt="Kapak görseli" className="h-48 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setCoverImageUrl(null)}
                  aria-label="Görseli kaldır"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-dark/70 text-white hover:bg-dark"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="coverImageFile"
                className="flex max-w-sm cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center transition-colors hover:border-brand/40"
              >
                <ImagePlus className="h-6 w-6 text-muted" />
                <span className="text-sm font-medium text-dark">
                  {isUploadingCover ? "Yükleniyor..." : "Kapak görseli yüklemek için tıklayın"}
                </span>
                <span className="text-xs text-muted">PNG, JPG, WEBP — en az 1200x600px önerilir</span>
              </label>
            )}
            <input
              id="coverImageFile"
              type="file"
              accept="image/*"
              className="hidden"
              disabled={isUploadingCover}
              onChange={handleCoverChange}
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-dark">Galeri Görselleri</p>
            <div className="flex flex-wrap gap-3">
              {galleryImages.map((url, index) => (
                <div key={url} className="relative h-24 w-24 overflow-hidden rounded-md border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={`Galeri ${index + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== index))}
                    aria-label="Görseli kaldır"
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-dark/70 text-white hover:bg-dark"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label
                htmlFor="galleryFiles"
                className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-surface text-center hover:border-brand/40"
              >
                <Plus className="h-4 w-4 text-muted" />
                <span className="text-[11px] text-muted">{isUploadingGallery ? "..." : "Ekle"}</span>
              </label>
            </div>
            <input
              id="galleryFiles"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={isUploadingGallery}
              onChange={handleGalleryChange}
            />
          </div>

          {uploadError ? <p className="text-sm text-rose-600">{uploadError}</p> : null}
        </CardContent>
      </Card>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
        {currentStatus && currentStatus !== "inactive" ? (
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            className="border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 sm:mr-auto"
            onClick={(event) => {
              const formEl = event.currentTarget.closest("form");
              if (formEl && formEl.reportValidity()) {
                onSave(formEl, "inactive", stagedDepartures);
              }
            }}
          >
            {isSaving ? "Kaydediliyor..." : "Pasife Al"}
          </Button>
        ) : null}
        <Button type="submit" variant="outline" disabled={isSaving}>
          {isSaving ? "Kaydediliyor..." : submitLabel}
        </Button>
        <Button
          type="button"
          disabled={isSaving}
          onClick={(event) => {
            const formEl = event.currentTarget.closest("form");
            if (formEl && formEl.reportValidity()) {
              onSave(formEl, "published", stagedDepartures);
            }
          }}
        >
          {isSaving ? "Kaydediliyor..." : publishLabel}
        </Button>
      </div>
    </form>
  );
}
