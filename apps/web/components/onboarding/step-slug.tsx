"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import type { AgencyDTO, OnboardingStatusDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

interface SlugAvailability {
  normalized: string;
  available: boolean;
  reason: "reserved" | "taken" | null;
  suggestion: string | null;
}

interface StepSlugProps {
  agency: AgencyDTO;
  onSaved: (onboarding: OnboardingStatusDTO, agencyPatch: Partial<AgencyDTO>) => void;
  onBack: () => void;
}

export function StepSlug({ agency, onSaved, onBack }: StepSlugProps) {
  const { token } = useAuthContext();
  const [slug, setSlug] = useState(agency.slug ?? "");
  const [availability, setAvailability] = useState<SlugAvailability | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!token) return;
    const trimmed = slug.trim();
    if (!trimmed) {
      setAvailability(null);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsChecking(true);
      try {
        const result = await apiClient.get<SlugAvailability>(
          `/onboarding/slug-availability?slug=${encodeURIComponent(trimmed)}`,
          token
        );
        setAvailability(result);
      } catch {
        setAvailability(null);
      } finally {
        setIsChecking(false);
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [slug, token]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setIsSaving(true);

    try {
      const onboarding = await apiClient.patch<OnboardingStatusDTO>(
        "/onboarding/slug",
        { slug },
        token
      );
      onSaved(onboarding, { slug: availability?.normalized ?? slug });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Web sitesi adresi kaydedilemedi.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  const canSubmit = Boolean(slug.trim()) && !isSaving && (availability ? availability.available : true);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-dark">Web sitenizin adresi</h2>
        <p className="mt-1 text-sm text-muted">
          Müşterileriniz acentenize bu adresten ulaşacak. İstediğiniz zaman değiştirebilirsiniz.
        </p>
      </div>

      <div>
        <label htmlFor="agency-slug" className="mb-1.5 block text-sm font-medium text-dark">
          Adres
        </label>
        <div className="flex items-stretch overflow-hidden rounded-md border border-border focus-within:border-brand">
          <span className="flex items-center bg-surface px-3 text-sm text-muted">turventa.com/agency/</span>
          <input
            id="agency-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="min-w-0 flex-1 bg-white px-2 py-2 text-sm text-dark outline-none"
            placeholder="acente-adiniz"
            required
          />
          <span className="flex w-9 items-center justify-center">
            {isChecking ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted" />
            ) : availability && slug.trim() ? (
              availability.available ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <X className="h-4 w-4 text-rose-600" />
              )
            ) : null}
          </span>
        </div>

        {availability && !availability.available && slug.trim() ? (
          <div className="mt-2 text-sm text-rose-600">
            <p>
              {availability.reason === "reserved"
                ? "Bu adres sistem tarafından ayrılmıştır, başka bir adres seçin."
                : "Bu adres başka bir acente tarafından kullanılıyor."}
            </p>
            {availability.suggestion ? (
              <button
                type="button"
                onClick={() => setSlug(availability.suggestion!)}
                className="mt-1 font-medium text-brand underline-offset-2 hover:underline"
              >
                Öneri: {availability.suggestion}
              </button>
            ) : null}
          </div>
        ) : null}

        {availability && availability.available && slug.trim() ? (
          <p className="mt-2 text-sm text-emerald-600">
            turventa.com/agency/{availability.normalized} kullanılabilir.
          </p>
        ) : null}
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Geri
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          {isSaving ? "Kaydediliyor..." : "Devam Et"}
        </Button>
      </div>
    </form>
  );
}
