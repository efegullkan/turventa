"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { TourForm } from "@/components/dashboard/tour-form";
import type { StagedDeparture } from "@/components/dashboard/departures-stager";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import type { TourDTO, TourStatus } from "@turventa/shared";

export default function NewTourPage() {
  const router = useRouter();
  const { token } = useAuthContext();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      // Departures staged during creation are persisted only after the tour
      // itself exists — a partial failure here still leaves the tour saved,
      // so we surface it as a warning rather than blocking navigation.
      const failures: string[] = [];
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
          failures.push(`${departure.startDate} – ${departure.endDate}`);
        }
      }

      if (failures.length > 0) {
        // The tour itself saved fine — send the agency to its edit page
        // (DeparturesManager) to retry just the dates that failed, instead
        // of silently dropping them or risking a duplicate tour on retry.
        router.push(`/dashboard/tours/${tour.id}/edit`);
        return;
      }

      router.push("/dashboard/tours");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Tur kaydedilemedi. Lütfen tekrar deneyin.");
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Yeni Tur"
        subtitle="Turunuzun bilgilerini girerek taslak oluşturun veya doğrudan yayınlayın."
      />
      <TourForm isSaving={isSaving} error={error} onSave={handleSave} token={token} showDeparturesStager />
    </div>
  );
}
