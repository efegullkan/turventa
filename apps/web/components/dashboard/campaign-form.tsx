"use client";

import { useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import type { CampaignDetailDTO, DiscountCodeDTO, TourDTO } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError, apiClient } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

interface FormState {
  name: string;
  description: string;
  shortPromoText: string;
  bannerImageUrl: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  maxDiscountAmount: string;
  minimumAmount: string;
  startAt: string;
  endAt: string;
  usageLimit: string;
  perCustomerLimit: string;
  appliesToAllTours: boolean;
  requiresCode: boolean;
  showOnPublicSite: boolean;
  showOnHomepageBanner: boolean;
  showDiscountTagOnCards: boolean;
  priority: string;
  terms: string;
  tourIds: string[];
}

function emptyForm(): FormState {
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    name: "",
    description: "",
    shortPromoText: "",
    bannerImageUrl: "",
    discountType: "percentage",
    discountValue: "",
    maxDiscountAmount: "",
    minimumAmount: "",
    startAt: toLocalInputValue(now.toISOString()),
    endAt: toLocalInputValue(in30Days.toISOString()),
    usageLimit: "",
    perCustomerLimit: "",
    appliesToAllTours: true,
    requiresCode: false,
    showOnPublicSite: true,
    showOnHomepageBanner: false,
    showDiscountTagOnCards: true,
    priority: "0",
    terms: "",
    tourIds: [],
  };
}

function fromCampaign(campaign: CampaignDetailDTO): FormState {
  return {
    name: campaign.name,
    description: campaign.description ?? "",
    shortPromoText: campaign.shortPromoText ?? "",
    bannerImageUrl: campaign.bannerImageUrl ?? "",
    discountType: campaign.discountType,
    discountValue: String(campaign.discountValue),
    maxDiscountAmount: campaign.maxDiscountAmount !== null ? String(campaign.maxDiscountAmount) : "",
    minimumAmount: campaign.minimumAmount !== null ? String(campaign.minimumAmount) : "",
    startAt: toLocalInputValue(campaign.startAt),
    endAt: toLocalInputValue(campaign.endAt),
    usageLimit: campaign.usageLimit !== null ? String(campaign.usageLimit) : "",
    perCustomerLimit: campaign.perCustomerLimit !== null ? String(campaign.perCustomerLimit) : "",
    appliesToAllTours: campaign.appliesToAllTours,
    requiresCode: campaign.requiresCode,
    showOnPublicSite: campaign.showOnPublicSite,
    showOnHomepageBanner: campaign.showOnHomepageBanner,
    showDiscountTagOnCards: campaign.showDiscountTagOnCards,
    priority: String(campaign.priority),
    terms: campaign.terms ?? "",
    tourIds: campaign.tourIds,
  };
}

interface CampaignFormProps {
  tours: TourDTO[];
  campaign?: CampaignDetailDTO;
  onSaved: (campaignId: string) => void;
  onCancel: () => void;
}

export function CampaignForm({ tours, campaign, onSaved, onCancel }: CampaignFormProps) {
  const { token } = useAuthContext();
  const [form, setForm] = useState<FormState>(campaign ? fromCampaign(campaign) : emptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [existingCodes, setExistingCodes] = useState<DiscountCodeDTO[]>(campaign?.codes ?? []);
  const [newCodes, setNewCodes] = useState<string[]>([]);
  const [codeInput, setCodeInput] = useState("");

  async function handleBannerFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;

    setUploadError(null);
    setIsUploadingBanner(true);
    try {
      const url = await apiClient.upload(file, token);
      setForm((prev) => ({ ...prev, bannerImageUrl: url }));
    } catch (err) {
      setUploadError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploadingBanner(false);
    }
  }

  function stageCode() {
    const normalized = codeInput.trim().toUpperCase();
    if (!normalized) return;
    if (existingCodes.some((c) => c.code === normalized) || newCodes.includes(normalized)) {
      setError("Bu kod zaten eklendi.");
      return;
    }
    setNewCodes((prev) => [...prev, normalized]);
    setCodeInput("");
    setError(null);
  }

  function removeStagedCode(code: string) {
    setNewCodes((prev) => prev.filter((c) => c !== code));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setIsSaving(true);

    const payload = {
      name: form.name,
      description: form.description || null,
      shortPromoText: form.shortPromoText || null,
      bannerImageUrl: form.bannerImageUrl || null,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
      minimumAmount: form.minimumAmount ? Number(form.minimumAmount) : null,
      startAt: new Date(form.startAt).toISOString(),
      endAt: new Date(form.endAt).toISOString(),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perCustomerLimit: form.perCustomerLimit ? Number(form.perCustomerLimit) : null,
      appliesToAllTours: form.appliesToAllTours,
      requiresCode: form.requiresCode,
      showOnPublicSite: form.showOnPublicSite,
      showOnHomepageBanner: form.showOnHomepageBanner,
      showDiscountTagOnCards: form.showDiscountTagOnCards,
      priority: Number(form.priority) || 0,
      terms: form.terms || null,
      tourIds: form.appliesToAllTours ? [] : form.tourIds,
    };

    try {
      const result = campaign
        ? await apiClient.patch<{ id: string }>(`/campaigns/${campaign.id}`, payload, token)
        : await apiClient.post<{ id: string }>("/campaigns", payload, token);

      if (newCodes.length > 0) {
        const stillFailing: string[] = [];
        const succeeded: DiscountCodeDTO[] = [];
        for (const code of newCodes) {
          try {
            const created = await apiClient.post<DiscountCodeDTO>(`/campaigns/${result.id}/codes`, { code }, token);
            succeeded.push(created);
          } catch {
            stillFailing.push(code);
          }
        }
        if (succeeded.length > 0) {
          setExistingCodes((prev) => [...prev, ...succeeded]);
        }
        setNewCodes(stillFailing);
        if (stillFailing.length > 0) {
          setError(`Kampanya kaydedildi, ancak şu kodlar eklenemedi (muhtemelen zaten kullanılıyor): ${stillFailing.join(", ")}. Düzeltip tekrar kaydedin.`);
          setIsSaving(false);
          return;
        }
      }

      onSaved(result.id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kampanya kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  function toggleTour(tourId: string) {
    setForm((prev) => ({
      ...prev,
      tourIds: prev.tourIds.includes(tourId) ? prev.tourIds.filter((id) => id !== tourId) : [...prev.tourIds, tourId],
    }));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-dark">Temel Bilgiler</h3>
        <div>
          <label htmlFor="campaignName" className="mb-1.5 block text-sm font-medium text-dark">
            Kampanya Adı
          </label>
          <Input id="campaignName" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label htmlFor="campaignShortPromo" className="mb-1.5 block text-sm font-medium text-dark">
            Kısa Tanıtım Metni <span className="font-normal text-muted">(public sitede gösterilir)</span>
          </label>
          <Input
            id="campaignShortPromo"
            maxLength={200}
            value={form.shortPromoText}
            onChange={(e) => setForm({ ...form, shortPromoText: e.target.value })}
            placeholder="Örn. Yaz tatiline özel %15 indirim"
          />
        </div>
        <div>
          <label htmlFor="campaignDescription" className="mb-1.5 block text-sm font-medium text-dark">
            Açıklama <span className="font-normal text-muted">(opsiyonel)</span>
          </label>
          <Textarea id="campaignDescription" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-dark">
            Banner Görseli <span className="font-normal text-muted">(opsiyonel)</span>
          </p>
          {form.bannerImageUrl ? (
            <div className="relative w-full max-w-sm overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.bannerImageUrl} alt="Banner görseli" className="h-40 w-full object-cover" />
              <button
                type="button"
                onClick={() => setForm({ ...form, bannerImageUrl: "" })}
                aria-label="Görseli kaldır"
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-dark/70 text-white hover:bg-dark"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="campaignBannerFile"
              className="flex max-w-sm cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface px-6 py-8 text-center transition-colors hover:border-brand/40"
            >
              <ImagePlus className="h-6 w-6 text-muted" />
              <span className="text-sm font-medium text-dark">{isUploadingBanner ? "Yükleniyor..." : "Banner görseli yüklemek için tıklayın"}</span>
              <span className="text-xs text-muted">PNG, JPG, WEBP</span>
            </label>
          )}
          <input
            id="campaignBannerFile"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={isUploadingBanner}
            onChange={handleBannerFileChange}
          />
          {uploadError ? <p className="mt-1.5 text-sm text-rose-600">{uploadError}</p> : null}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-dark">İndirim</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="campaignDiscountType" className="mb-1.5 block text-sm font-medium text-dark">
              İndirim Türü
            </label>
            <Select
              id="campaignDiscountType"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value as "percentage" | "fixed" })}
            >
              <option value="percentage">Yüzde (%)</option>
              <option value="fixed">Sabit Tutar</option>
            </Select>
          </div>
          <div>
            <label htmlFor="campaignDiscountValue" className="mb-1.5 block text-sm font-medium text-dark">
              İndirim Değeri
            </label>
            <Input
              id="campaignDiscountValue"
              type="number"
              min={0}
              step="0.01"
              required
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            />
          </div>
          {form.discountType === "percentage" ? (
            <div>
              <label htmlFor="campaignMaxDiscount" className="mb-1.5 block text-sm font-medium text-dark">
                İndirim Üst Limiti <span className="font-normal text-muted">(opsiyonel)</span>
              </label>
              <Input
                id="campaignMaxDiscount"
                type="number"
                min={0}
                step="0.01"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
              />
            </div>
          ) : null}
        </div>
        <div>
          <label htmlFor="campaignMinAmount" className="mb-1.5 block text-sm font-medium text-dark">
            Minimum Rezervasyon Tutarı <span className="font-normal text-muted">(opsiyonel)</span>
          </label>
          <Input
            id="campaignMinAmount"
            type="number"
            min={0}
            step="0.01"
            className="max-w-[200px]"
            value={form.minimumAmount}
            onChange={(e) => setForm({ ...form, minimumAmount: e.target.value })}
          />
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-dark">Geçerlilik ve Limitler</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="campaignStartAt" className="mb-1.5 block text-sm font-medium text-dark">
              Başlangıç Tarihi
            </label>
            <Input
              id="campaignStartAt"
              type="datetime-local"
              required
              value={form.startAt}
              onChange={(e) => setForm({ ...form, startAt: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="campaignEndAt" className="mb-1.5 block text-sm font-medium text-dark">
              Bitiş Tarihi
            </label>
            <Input
              id="campaignEndAt"
              type="datetime-local"
              required
              value={form.endAt}
              onChange={(e) => setForm({ ...form, endAt: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="campaignUsageLimit" className="mb-1.5 block text-sm font-medium text-dark">
              Toplam Kullanım Limiti <span className="font-normal text-muted">(opsiyonel)</span>
            </label>
            <Input
              id="campaignUsageLimit"
              type="number"
              min={1}
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="campaignPerCustomerLimit" className="mb-1.5 block text-sm font-medium text-dark">
              Müşteri Başına Kullanım Limiti <span className="font-normal text-muted">(opsiyonel)</span>
            </label>
            <Input
              id="campaignPerCustomerLimit"
              type="number"
              min={1}
              value={form.perCustomerLimit}
              onChange={(e) => setForm({ ...form, perCustomerLimit: e.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-dark">Kapsam ve Kod</h3>
        <label className="flex items-center gap-2 text-sm text-dark">
          <input
            type="checkbox"
            checked={form.appliesToAllTours}
            onChange={(e) => setForm({ ...form, appliesToAllTours: e.target.checked })}
          />
          Tüm turlara uygula
        </label>
        {!form.appliesToAllTours ? (
          <div className="max-h-48 overflow-y-auto rounded-md border border-border p-3">
            {tours.length === 0 ? (
              <p className="text-sm text-muted">Henüz tur eklenmedi.</p>
            ) : (
              <div className="space-y-1.5">
                {tours.map((tour) => (
                  <label key={tour.id} className="flex items-center gap-2 text-sm text-dark">
                    <input type="checkbox" checked={form.tourIds.includes(tour.id)} onChange={() => toggleTour(tour.id)} />
                    {tour.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        ) : null}
        <label className="flex items-center gap-2 text-sm text-dark">
          <input type="checkbox" checked={form.requiresCode} onChange={(e) => setForm({ ...form, requiresCode: e.target.checked })} />
          İndirim kodu gerektirsin
        </label>

        {form.requiresCode ? (
          <div className="rounded-md border border-border bg-surface p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">İndirim Kodları</p>
            {(existingCodes.length > 0 || newCodes.length > 0) ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {existingCodes.map((code) => (
                  <Badge key={code.id} variant={code.isActive ? "success" : "neutral"}>
                    {code.code}
                  </Badge>
                ))}
                {newCodes.map((code) => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-brand/40 bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand"
                  >
                    {code}
                    <button type="button" onClick={() => removeStagedCode(code)} aria-label={`${code} kodunu kaldır`}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mb-3 text-sm text-muted">Henüz kod eklenmedi. Kod eklemeden kaydederseniz kampanya kullanılamaz.</p>
            )}
            <div className="flex gap-2">
              <Input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    stageCode();
                  }
                }}
                placeholder="Örn. YAZ2027"
                className="max-w-[200px]"
              />
              <Button type="button" variant="outline" size="sm" onClick={stageCode} disabled={!codeInput.trim()}>
                <Plus className="h-4 w-4" />
                Ekle
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-muted">Kaydet&apos;e bastığınızda eklenen kodlar kampanyaya kaydedilir.</p>
          </div>
        ) : null}

        <div>
          <label htmlFor="campaignTerms" className="mb-1.5 block text-sm font-medium text-dark">
            Kampanya Koşulları <span className="font-normal text-muted">(opsiyonel)</span>
          </label>
          <Textarea id="campaignTerms" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-dark">Public Site Görünürlüğü</h3>
        <label className="flex items-center gap-2 text-sm text-dark">
          <input
            type="checkbox"
            checked={form.showOnPublicSite}
            onChange={(e) => setForm({ ...form, showOnPublicSite: e.target.checked })}
          />
          Public sitede tanıtım göster
        </label>
        <label className="flex items-center gap-2 text-sm text-dark">
          <input
            type="checkbox"
            checked={form.showOnHomepageBanner}
            onChange={(e) => setForm({ ...form, showOnHomepageBanner: e.target.checked })}
          />
          Ana sayfada &quot;Kampanyalar&quot; bölümünde göster
        </label>
        <label className="flex items-center gap-2 text-sm text-dark">
          <input
            type="checkbox"
            checked={form.showDiscountTagOnCards}
            onChange={(e) => setForm({ ...form, showDiscountTagOnCards: e.target.checked })}
          />
          Tur kartlarında indirim etiketi göster
        </label>
        <div className="max-w-[160px]">
          <label htmlFor="campaignPriority" className="mb-1.5 block text-sm font-medium text-dark">
            Öncelik
          </label>
          <Input id="campaignPriority" type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
          <p className="mt-1 text-xs text-muted">Aynı tur için birden fazla kampanya uygunsa en yüksek öncelikli olan gösterilir.</p>
        </div>
      </section>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-end gap-3 border-t border-border pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Kaydediliyor..." : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}
