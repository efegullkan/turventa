"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import type { DemoSiteDTO, DemoSiteInput } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { DemoForm } from "@/components/admin/demo-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { demoUrl } from "@/lib/demo/admin";

export default function EditDemoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token } = useAdminAuthContext();
  const [demo, setDemo] = useState<DemoSiteDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(searchParams.get("yeni") ? "Demo hazır! Bağlantıyı kopyalayıp müşteriye gönderebilirsiniz." : null);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setDemo(await apiClient.get<DemoSiteDTO>(`/admin/demos/${params.id}`, token));
    } catch (err) {
      setLoadError(err instanceof ApiClientError ? err.message : "Demo yüklenemedi.");
    } finally {
      setIsLoading(false);
    }
  }, [token, params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(input: DemoSiteInput) {
    if (!token) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      setDemo(await apiClient.patch<DemoSiteDTO>(`/admin/demos/${params.id}`, input, token));
      setNotice("Değişiklikler kaydedildi; açık demo sayfasını yenilediğinizde görünür.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!token) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/admin/demos/${params.id}`, token);
      router.push("/admin/demolar");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Demo silinemedi.");
      setConfirmOpen(false);
      setDeleting(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;
  if (loadError || !demo) return <p className="text-sm text-rose-600">{loadError ?? "Demo bulunamadı."}</p>;

  return (
    <div className="space-y-6">
      <Link href="/admin/demolar" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-dark">
        <ArrowLeft className="h-4 w-4" />
        Demolar
      </Link>
      <PageHeader
        title={demo.name}
        subtitle="Bilgileri, logoyu, kategoriyi ve renkleri istediğiniz zaman değiştirebilirsiniz; bağlantı aynı kalır."
        actions={
          <a
            href={demoUrl(demo.slug)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand/90"
          >
            <ExternalLink className="h-4 w-4" />
            Siteyi aç
          </a>
        }
      />

      {notice ? <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</p> : null}

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Demo bağlantısı</p>
            <p className="truncate font-mono text-sm text-dark">{demoUrl(demo.slug)}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              navigator.clipboard
                ?.writeText(demoUrl(demo.slug))
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                })
                .catch(() => undefined);
            }}
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? "Kopyalandı" : "Kopyala"}
          </Button>
        </CardContent>
      </Card>

      <DemoForm initial={demo} submitLabel="Değişiklikleri kaydet" busy={busy} error={error} onSubmit={save} />

      <Card className="border-rose-200">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-dark">Demoyu sil</p>
            <p className="text-sm text-muted">Demo ve bağlantısı kalıcı olarak kaldırılır. Müşteri artık siteyi açamaz.</p>
          </div>
          <Button type="button" variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Demoyu sil
          </Button>
        </CardContent>
      </Card>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Demo silinsin mi?" description={`"${demo.name}" demosu kalıcı olarak kaldırılacak.`}>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={deleting}>
            Vazgeç
          </Button>
          <Button type="button" className="bg-rose-600 hover:bg-rose-700" onClick={() => void remove()} disabled={deleting}>
            {deleting ? "Siliniyor..." : "Evet, sil"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
