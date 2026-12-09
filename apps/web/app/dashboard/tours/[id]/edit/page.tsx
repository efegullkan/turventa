"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DeparturesManager } from "@/components/dashboard/departures-manager";
import { TourForm, type TourFormValues } from "@/components/dashboard/tour-form";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { TourStatusBadge } from "@/components/dashboard/tour-status-badge";
import type { TourDTO, TourStatus } from "@turventa/shared";

export default function EditTourPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { token } = useAuthContext();

  const [tour, setTour] = useState<TourDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiClient
      .get<TourDTO>(`/tours/${params.id}`, token)
      .then(setTour)
      .catch((err) => {
        setLoadError(err instanceof ApiClientError ? err.message : "Tur yüklenemedi.");
      })
      .finally(() => setIsLoading(false));
  }, [token, params.id]);

  function handleSave(formEl: HTMLFormElement, status: TourStatus) {
    if (!token) return;
    setSaveError(null);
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

    apiClient
      .patch(`/tours/${params.id}`, payload, token)
      .then(() => router.push("/dashboard/tours"))
      .catch((err) => {
        setSaveError(err instanceof ApiClientError ? err.message : "Tur güncellenemedi. Lütfen tekrar deneyin.");
      })
      .finally(() => setIsSaving(false));
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Turu Düzenle" subtitle="Tur bilgilerini güncelleyin." />
        <p className="text-sm text-muted">Yükleniyor...</p>
      </div>
    );
  }

  if (loadError || !tour) {
    return (
      <div className="space-y-6">
        <PageHeader title="Turu Düzenle" subtitle="Tur bilgilerini güncelleyin." />
        <p className="text-sm text-rose-600">{loadError ?? "Tur bulunamadı."}</p>
      </div>
    );
  }

  const defaultValues: Partial<TourFormValues> = {
    name: tour.name,
    shortDescription: tour.shortDescription,
    description: tour.description,
    location: tour.location,
    categoryId: tour.categoryId,
    price: String(tour.pricePerPerson),
    currency: tour.currency,
    durationDays: String(tour.durationDays),
    durationNights: String(tour.durationNights),
    capacity: String(tour.capacity),
    startDate: tour.startDate,
    endDate: tour.endDate,
    included: tour.included ?? "",
    excluded: tour.excluded ?? "",
    itinerary: tour.itinerary ?? "",
    importantInfo: tour.importantInfo ?? "",
    coverImageUrl: tour.coverImageUrl,
    galleryImages: tour.galleryImages ?? [],
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Turu Düzenle"
        subtitle={`"${tour.name}" turunun bilgilerini güncelleyin.`}
        actions={<TourStatusBadge status={tour.status} />}
      />
      <TourForm
        defaultValues={defaultValues}
        isSaving={isSaving}
        error={saveError}
        token={token}
        onSave={handleSave}
        submitLabel="Taslak Olarak Kaydet"
        publishLabel={tour.status === "published" ? "Güncelle" : "Kaydet ve Yayınla"}
        currentStatus={tour.status}
      />

      <Card>
        <CardHeader>
          <CardTitle>Kalkış Tarihleri ve Kontenjan</CardTitle>
        </CardHeader>
        <CardContent>
          <DeparturesManager tourId={tour.id} currency={tour.currency} />
        </CardContent>
      </Card>
    </div>
  );
}
