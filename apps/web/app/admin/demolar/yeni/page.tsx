"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { DemoSiteDTO, DemoSiteInput } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { DemoForm } from "@/components/admin/demo-form";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";

export default function NewDemoPage() {
  const { token } = useAdminAuthContext();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(input: DemoSiteInput) {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const demo = await apiClient.post<DemoSiteDTO>("/admin/demos", input, token);
      router.push(`/admin/demolar/${demo.id}?yeni=1`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Demo oluşturulamadı.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/admin/demolar" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark">
        <ArrowLeft className="h-4 w-4" />
        Demolar
      </Link>
      <PageHeader title="Yeni demo oluştur" subtitle="Müşterinin logosu ve bilgileriyle, seçtiğiniz kategorinin hazır içeriğiyle çalışan bir örnek site hazırlayın." />
      <DemoForm submitLabel="Demoyu oluştur" busy={busy} error={error} onSubmit={create} />
    </div>
  );
}
