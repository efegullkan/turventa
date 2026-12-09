"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { CampaignForm } from "@/components/dashboard/campaign-form";
import { apiClient } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import type { TourDTO } from "@turventa/shared";

export default function NewCampaignPage() {
  const { token } = useAuthContext();
  const router = useRouter();
  const [tours, setTours] = useState<TourDTO[]>([]);

  useEffect(() => {
    if (!token) return;
    apiClient.get<TourDTO[]>("/tours", token).then(setTours);
  }, [token]);

  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Kampanya" subtitle="Yeni bir indirim kampanyası oluşturun." />
      <div className="max-w-3xl rounded-lg border border-border bg-white p-6">
        <CampaignForm
          tours={tours}
          onSaved={(id) => router.push(`/dashboard/campaigns/${id}`)}
          onCancel={() => router.push("/dashboard/campaigns")}
        />
      </div>
    </div>
  );
}
