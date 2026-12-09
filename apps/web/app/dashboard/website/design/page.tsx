"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Lock, X } from "lucide-react";
import { Check } from "lucide-react";
import type { WebsiteDesignDirection, WebsiteTheme } from "@turventa/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WebsiteDirectionPreview } from "@/components/dashboard/website-direction-preview";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ApiClientError, apiClient } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { useBilling } from "@/lib/billing-context";
import { PLAN_PATH } from "@/lib/billing";
import { cn } from "@/lib/utils";

const DIRECTIONS: Array<{ value: WebsiteDesignDirection; label: string; description: string }> = [
  { value: "premium_travel", label: "Premium Travel", description: "Büyük görseller, zarif tipografi, geniş boşluklar." },
  { value: "modern_travel", label: "Modern Travel", description: "Dengeli, temiz, kolay taranabilir." },
  { value: "adventure_discovery", label: "Adventure & Discovery", description: "Dinamik, enerjik, keşif odaklı." },
];

const BUTTON_STYLES = [
  { value: "rounded", label: "Yuvarlak" },
  { value: "pill", label: "Hap" },
  { value: "square", label: "Köşeli" },
];
const RADII = [
  { value: "none", label: "Yok" },
  { value: "sm", label: "Küçük" },
  { value: "md", label: "Orta" },
  { value: "lg", label: "Büyük" },
  { value: "full", label: "Tam" },
];
const CARD_STYLES = [
  { value: "flat", label: "Düz" },
  { value: "bordered", label: "Çerçeveli" },
  { value: "shadow", label: "Gölgeli" },
];
const CONTENT_WIDTHS = [
  { value: "narrow", label: "Dar" },
  { value: "normal", label: "Normal" },
  { value: "wide", label: "Geniş" },
];
const SPACING_DENSITIES = [
  { value: "compact", label: "Sıkı" },
  { value: "comfortable", label: "Rahat" },
  { value: "spacious", label: "Ferah" },
];
const HEADING_FONTS = [
  { value: "fraunces", label: "Fraunces (sıcak serif)" },
  { value: "playfair", label: "Playfair Display (klasik)" },
  { value: "inter", label: "Inter (modern sans)" },
];
const BODY_FONTS = [
  { value: "inter", label: "Inter" },
  { value: "workSans", label: "Work Sans" },
];

const COLOR_FIELDS: Array<{ key: keyof WebsiteTheme; label: string }> = [
  { key: "primaryColor", label: "Ana Renk" },
  { key: "secondaryColor", label: "İkincil Renk" },
  { key: "accentColor", label: "Vurgu Rengi" },
  { key: "backgroundColor", label: "Arka Plan" },
  { key: "headingTextColor", label: "Başlık Metni" },
  { key: "bodyTextColor", label: "Gövde Metni" },
];

export default function WebsiteDesignPage() {
  const { token } = useAuthContext();
  const router = useRouter();
  const { billing } = useBilling();
  const designsLocked = billing?.currentPackage?.features.premiumDesigns === false;
  const [theme, setTheme] = useState<WebsiteTheme | null>(null);
  const [savedTheme, setSavedTheme] = useState<WebsiteTheme | null>(null);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    websiteStudioApi
      .getOverview(token)
      .then((data) => {
        setTheme(data.settings.theme);
        setSavedTheme(data.settings.theme);
        setHasUnpublishedChanges(data.settings.hasUnpublishedChanges);
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Tema yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  useEffect(load, [load]);

  const isDirty = theme !== null && savedTheme !== null && JSON.stringify(theme) !== JSON.stringify(savedTheme);

  function updateField<K extends keyof WebsiteTheme>(key: K, value: WebsiteTheme[K]) {
    setTheme((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSavedMessage(null);
    setPublishMessage(null);
  }

  async function handleDirectionClick(direction: WebsiteDesignDirection) {
    if (!token) return;
    setError(null);
    setPublishMessage(null);
    setIsSaving(true);
    try {
      const updated = await websiteStudioApi.setDesignDirection(direction, token);
      setTheme(updated);
      setSavedTheme(updated);
      setHasUnpublishedChanges(true);
      setSavedMessage("Tasarım yönü uygulandı.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Tasarım yönü uygulanamadı.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSave() {
    if (!token || !theme) return;
    setError(null);
    setPublishMessage(null);
    setIsSaving(true);
    try {
      const updated = await websiteStudioApi.updateTheme(theme, token);
      setTheme(updated);
      setSavedTheme(updated);
      setHasUnpublishedChanges(true);
      setSavedMessage("Değişiklikler taslak olarak kaydedildi.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish() {
    if (!token) return;
    setPublishError(null);
    setIsPublishing(true);
    try {
      await websiteStudioApi.publish(token);
      setHasUnpublishedChanges(false);
      setPublishMessage("Siteniz yayınlandı.");
    } catch (err) {
      setPublishError(err instanceof ApiClientError ? err.message : "Yayınlama başarısız oldu.");
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleImageUpload(field: "logoUrl" | "logoDarkUrl" | "faviconUrl", file: File) {
    if (!token) return;
    setUploadingField(field);
    setError(null);
    try {
      const url = await apiClient.upload(file, token);
      updateField(field, url);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setUploadingField(null);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;
  if (!theme) return <p className="text-sm text-rose-600">{error ?? "Tema yüklenemedi."}</p>;

  return (
    <div className="space-y-6 pb-24">
      <Card>
        <CardHeader>
          <CardTitle>Tasarım Yönü</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {DIRECTIONS.map((direction) => {
            const isActive = theme.designDirection === direction.value;
            const isLocked = designsLocked && direction.value !== "modern_travel" && !isActive;
            return (
              <button
                key={direction.value}
                type="button"
                onClick={() => (isLocked ? router.push(PLAN_PATH) : handleDirectionClick(direction.value))}
                disabled={isSaving}
                className={cn(
                  "relative rounded-xl border p-3 text-left transition-colors",
                  isActive ? "border-brand bg-brand/5" : "border-border hover:border-brand/40"
                )}
              >
                {isActive ? (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
                <div className={cn("relative", isLocked && "opacity-60")}>
                  <WebsiteDirectionPreview direction={direction.value} />
                  {isLocked ? (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-dark/80 px-3 py-1.5 text-xs font-semibold text-white">
                        <Lock className="h-3.5 w-3.5" />
                        Plan yükselterek aç
                      </span>
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm font-semibold text-dark">{direction.label}</p>
                <p className="mt-1 text-xs text-muted">{direction.description}</p>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Marka Görselleri</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <ImageField
            label="Logo"
            value={theme.logoUrl}
            isUploading={uploadingField === "logoUrl"}
            onUpload={(file) => handleImageUpload("logoUrl", file)}
            onClear={() => updateField("logoUrl", null)}
          />
          <ImageField
            label="Koyu Zemin Logosu (opsiyonel)"
            value={theme.logoDarkUrl}
            isUploading={uploadingField === "logoDarkUrl"}
            onUpload={(file) => handleImageUpload("logoDarkUrl", file)}
            onClear={() => updateField("logoDarkUrl", null)}
          />
          <ImageField
            label="Favicon"
            value={theme.faviconUrl}
            isUploading={uploadingField === "faviconUrl"}
            onUpload={(file) => handleImageUpload("faviconUrl", file)}
            onClear={() => updateField("faviconUrl", null)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Renkler</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {COLOR_FIELDS.map((field) => (
            <div key={field.key}>
              <label className="mb-1.5 block text-sm font-medium text-dark">{field.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={theme[field.key] as string}
                  onChange={(e) => updateField(field.key, e.target.value as never)}
                  className="h-10 w-10 shrink-0 cursor-pointer rounded-md border border-border"
                />
                <input
                  value={theme[field.key] as string}
                  onChange={(e) => updateField(field.key, e.target.value as never)}
                  className="h-10 min-w-0 flex-1 rounded-md border border-border px-2 text-sm"
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tipografi</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Başlık Fontu</label>
            <Select value={theme.headingFont} onChange={(e) => updateField("headingFont", e.target.value as never)}>
              {HEADING_FONTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Gövde Fontu</label>
            <Select value={theme.bodyFont} onChange={(e) => updateField("bodyFont", e.target.value as never)}>
              {BODY_FONTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Yerleşim ve Stil</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Buton Stili</label>
            <Select value={theme.buttonStyle} onChange={(e) => updateField("buttonStyle", e.target.value as never)}>
              {BUTTON_STYLES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Köşe Yuvarlaklığı</label>
            <Select value={theme.cornerRadius} onChange={(e) => updateField("cornerRadius", e.target.value as never)}>
              {RADII.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Kart Görünümü</label>
            <Select value={theme.cardStyle} onChange={(e) => updateField("cardStyle", e.target.value as never)}>
              {CARD_STYLES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">İçerik Genişliği</label>
            <Select value={theme.contentWidth} onChange={(e) => updateField("contentWidth", e.target.value as never)}>
              {CONTENT_WIDTHS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Boşluk Yoğunluğu</label>
            <Select
              value={theme.spacingDensity}
              onChange={(e) => updateField("spacingDensity", e.target.value as never)}
            >
              {SPACING_DENSITIES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      {isDirty ? (
        <div className="sticky bottom-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/95 p-4 shadow-lifted backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-amber-900">Kaydedilmemiş değişiklikleriniz var.</p>
          <Button onClick={handleSave} disabled={isSaving} className="shrink-0">
            {isSaving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </div>
      ) : hasUnpublishedChanges ? (
        <div className="sticky bottom-4 flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4 shadow-lifted backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-dark">Değişiklikleriniz kaydedildi ancak henüz yayında değil.</p>
            {publishError ? <p className="mt-1 text-sm text-rose-600">{publishError}</p> : null}
            {publishMessage ? <p className="mt-1 text-sm text-emerald-600">{publishMessage}</p> : null}
          </div>
          <Button onClick={handlePublish} disabled={isPublishing} className="shrink-0">
            {isPublishing ? "Yayınlanıyor..." : "Yayınla"}
          </Button>
        </div>
      ) : (
        <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border border-border bg-white/95 p-4 shadow-lifted backdrop-blur">
          {savedMessage ? <p className="text-sm text-emerald-600">{savedMessage}</p> : null}
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </div>
      )}
    </div>
  );
}

function ImageField({
  label,
  value,
  isUploading,
  onUpload,
  onClear,
}: {
  label: string;
  value: string | null;
  isUploading: boolean;
  onUpload: (file: File) => void;
  onClear: () => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-dark">{label}</p>
      {value ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={label} className="h-20 w-20 rounded-lg border border-border object-contain p-1" />
          <button
            type="button"
            onClick={onClear}
            aria-label={`${label} kaldır`}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-dark/80 text-white hover:bg-dark"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={`upload-${label}`}
          className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-surface text-center hover:border-brand/40"
        >
          <ImagePlus className="h-5 w-5 text-muted" />
          <span className="text-[10px] text-muted">{isUploading ? "..." : "Yükle"}</span>
        </label>
      )}
      <input
        id={`upload-${label}`}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={isUploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onUpload(file);
        }}
      />
    </div>
  );
}
