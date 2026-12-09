"use client";

import { useState } from "react";
import type { OnboardingStatusDTO, TourDTO, TourStatus } from "@turventa/shared";
import { TourForm } from "@/components/dashboard/tour-form";
import type { StagedDeparture } from "@/components/dashboard/departures-stager";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

interface StepFirstTourProps {
  onSaved: (onboarding: OnboardingStatusDTO) => void;
  onBack: () => void;
}

export function StepFirstTour({ onSaved, onBack }: StepFirstTourProps) {
  const { token } = useAuthContext();
  const [isSaving, setIsSaving] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function completeStep() {
    if (!token) return;
    const onboarding = await apiClient.post<OnboardingStatusDTO>("/onboarding/complete-tour-step", {}, token);
    onSaved(onboarding);
  }

  async function handleSave(formEl: HTMLFormElement, status: TourStatus, stagedDepartures: StagedDeparture[]) {
    if (!token) return;
    setError(null);
    setIsSaving(true);

    const formData = new FormData(formEl);
    const payload = {
      name: formData.get("name"),
      shortDescription: formData.get("shortDescription"),
      description: formData.get("description"),
      location: formData.get("location"),
      categoryId: formData.get("categoryId"),
      pricePerPerson: formData.get("price"),
      currency: formData.get("currency"),
      durationDays: formData.get("durationDays"),
      durationNights: formData.get("durationNights"),
      capacity: formData.get("capacity"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      coverImageUrl: formData.get("coverImageUrl"),
      galleryImages: formData.get("galleryImages"),
      included: formData.get("included"),
      excluded: formData.get("excluded"),
      itinerary: formData.get("itinerary"),
      importantInfo: formData.get("importantInfo"),
      status,
    };

    try {
      const tour = await apiClient.post<TourDTO>("/tours", payload, token);

      for (const departure of stagedDepartures) {
        try {
          await apiClient.post(
            `/tours/${tour.id}/departures`,
            {
              startDate: departure.startDate,
              endDate: departure.endDate,
              capacity: Number(departure.capacity),
              adultPrice: Number(departure.adultPrice),
              childPrice: Number(departure.childPrice),
              meetingPoint: departure.meetingPoint.trim() || undefined,
            },
            token
          );
        } catch {
          // The tour itself saved fine — a failed departure can still be
          // added later from the dashboard, so it never blocks onboarding.
        }
      }

      await completeStep();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Tur kaydedilemedi. Lütfen tekrar deneyin.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSkip() {
    setError(null);
    setIsSkipping(true);
    try {
      await completeStep();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Adım atlanamadı.");
    } finally {
      setIsSkipping(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-dark">İlk turunuzu ekleyin</h2>
          <p className="mt-1 text-sm text-muted">
            Bu adım isteğe bağlıdır — turlarınızı daha sonra panelden de ekleyebilirsiniz.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={handleSkip} disabled={isSaving || isSkipping}>
          {isSkipping ? "Atlanıyor..." : "Şimdilik Atla"}
        </Button>
      </div>

      <TourForm
        isSaving={isSaving}
        error={error}
        onSave={handleSave}
        token={token}
        submitLabel="Taslak Olarak Kaydet"
        publishLabel="Kaydet ve Devam Et"
        showDeparturesStager
      />

      <div className="flex justify-start">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSaving || isSkipping}>
          Geri
        </Button>
      </div>
    </div>
  );
}
