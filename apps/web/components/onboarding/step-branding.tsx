"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import type { AgencyDTO, OnboardingStatusDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

const DEFAULT_PRIMARY = "#4F6BFF";
const DEFAULT_SECONDARY = "#172554";

interface StepBrandingProps {
  agency: AgencyDTO;
  onSaved: (onboarding: OnboardingStatusDTO, agencyPatch: Partial<AgencyDTO>) => void;
  onBack: () => void;
}

export function StepBranding({ agency, onSaved, onBack }: StepBrandingProps) {
  const { token } = useAuthContext();
  const [logoUrl, setLogoUrl] = useState<string | null>(agency.logoUrl);
  const primaryColor = agency.primaryColor ?? DEFAULT_PRIMARY;
  const secondaryColor = agency.secondaryColor ?? DEFAULT_SECONDARY;
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;

    setError(null);
    setIsUploading(true);
    try {
      const url = await apiClient.upload(file, token);
      setLogoUrl(url);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Logo yüklenemedi.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setIsSaving(true);

    try {
      const onboarding = await apiClient.patch<OnboardingStatusDTO>(
        "/onboarding/branding",
        { logoUrl, primaryColor, secondaryColor },
        token
      );
      onSaved(onboarding, { logoUrl, primaryColor, secondaryColor });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Marka bilgileri kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-dark">Markanızı seçin</h2>
        <p className="mt-1 text-sm text-muted">
          Logo eklemek zorunlu değil — eklemezseniz acente adınızın baş harfi kullanılır.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-dark">Logo</p>
            {logoUrl ? (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="h-20 w-20 rounded-lg border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => setLogoUrl(null)}
                  aria-label="Logoyu kaldır"
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-dark/80 text-white hover:bg-dark"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="logo-file"
                className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-surface text-center hover:border-brand/40"
              >
                <ImagePlus className="h-5 w-5 text-muted" />
                <span className="text-[10px] text-muted">{isUploading ? "..." : "Yükle"}</span>
              </label>
            )}
            <input
              id="logo-file"
              type="file"
              accept="image/*"
              className="hidden"
              disabled={isUploading}
              onChange={handleLogoChange}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-dark">Önizleme</p>
          <div className="overflow-hidden rounded-lg border border-border">
            <div
              className="flex items-center gap-2 px-4 py-3"
              style={{ backgroundColor: secondaryColor }}
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="" className="h-7 w-7 rounded object-cover" />
              ) : (
                <span
                  className="flex h-7 w-7 items-center justify-center rounded text-xs font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {(agency.name || "A").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-sm font-semibold text-white">{agency.name || "Acente Adınız"}</span>
            </div>
            <div className="space-y-2 bg-white p-4">
              <p className="text-xs text-muted">İletişim</p>
              <p className="text-sm text-dark">{agency.phone || "Telefon numaranız"}</p>
              <p className="text-sm text-dark">{agency.email || "E-posta adresiniz"}</p>
              <button
                type="button"
                className="mt-2 rounded-md px-3 py-1.5 text-xs font-medium text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Rezervasyon Yap
              </button>
            </div>
          </div>
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Geri
        </Button>
        <Button type="submit" disabled={isSaving || isUploading}>
          {isSaving ? "Kaydediliyor..." : "Devam Et"}
        </Button>
      </div>
    </form>
  );
}
