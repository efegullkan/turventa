"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AgencyDTO, OnboardingStatusDTO } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

interface StepPreviewProps {
  agency: AgencyDTO;
  onPublished: (onboarding: OnboardingStatusDTO) => void;
  onBack: () => void;
}

const REQUIRED_CHECKS: Array<{ field: keyof AgencyDTO; label: string }> = [
  { field: "name", label: "Acente adı" },
  { field: "description", label: "Kısa açıklama" },
  { field: "phone", label: "Telefon" },
  { field: "email", label: "E-posta" },
  { field: "city", label: "Şehir" },
  { field: "slug", label: "Web sitesi adresi" },
];

export function StepPreview({ agency, onPublished, onBack }: StepPreviewProps) {
  const { token } = useAuthContext();
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missingFields = useMemo(
    () =>
      REQUIRED_CHECKS.filter(({ field }) => {
        const value = agency[field];
        return typeof value !== "string" || value.trim().length === 0;
      }),
    [agency]
  );

  async function handlePublish() {
    if (!token) return;
    setError(null);
    setIsPublishing(true);
    try {
      const onboarding = await apiClient.post<OnboardingStatusDTO>("/onboarding/complete", {}, token);
      onPublished(onboarding);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Yayınlama işlemi tamamlanamadı.");
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-dark">Web sitenizi önizleyin</h2>
        <p className="mt-1 text-sm text-muted">
          Yayınlamadan önce müşterilerinizin göreceği sayfayı aşağıda kontrol edebilirsiniz.
        </p>
      </div>

      {missingFields.length > 0 ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            Yayınlamadan önce tamamlanması gereken alanlar var:
          </p>
          <ul className="mt-2 list-inside list-disc text-sm text-amber-800">
            {missingFields.map(({ field, label }) => (
              <li key={field}>{label}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800">
          Tüm zorunlu bilgiler tamamlandı — siteniz yayına hazır.
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border bg-white px-4 py-2">
          <span className="truncate text-xs text-muted">turventa.com/agency/{agency.slug}</span>
          <a
            href={`/agency/${agency.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-xs font-medium text-brand hover:underline"
          >
            Yeni sekmede aç
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <iframe
          src={`/agency/${agency.slug}`}
          title="Site önizleme"
          className="h-[480px] w-full border-0 bg-white"
        />
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={isPublishing}>
          Geri
        </Button>
        <Button type="button" onClick={handlePublish} disabled={isPublishing || missingFields.length > 0}>
          {isPublishing ? "Yayınlanıyor..." : "Siteyi Yayınla"}
        </Button>
      </div>
    </div>
  );
}
