"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, MonitorPlay, Pencil, Plus, Trash2 } from "lucide-react";
import { DEMO_CATEGORIES, getDemoCategoryInfo } from "@turventa/shared";
import type { DemoSiteDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAdminAuthContext } from "@/lib/admin-auth-context";
import { demoUrl } from "@/lib/demo/admin";
import { formatDate } from "@/lib/utils";

function CopyLinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        navigator.clipboard
          ?.writeText(demoUrl(slug))
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          })
          .catch(() => undefined);
      }}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      {copied ? "Kopyalandı" : "Bağlantıyı kopyala"}
    </Button>
  );
}

export default function AdminDemosPage() {
  const { token } = useAdminAuthContext();
  const [demos, setDemos] = useState<DemoSiteDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [toDelete, setToDelete] = useState<DemoSiteDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setDemos(await apiClient.get<DemoSiteDTO[]>("/admin/demos", token));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Demolar yüklenemedi.");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return demos.filter((demo) => (!category || demo.categoryId === category) && (!query || demo.name.toLocaleLowerCase("tr").includes(query)));
  }, [demos, search, category]);

  async function confirmDelete() {
    if (!token || !toDelete) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/admin/demos/${toDelete.id}`, token);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Demo silinemedi.");
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demolar"
        subtitle="Henüz müşteri olmamış acentalar için hazırladığınız örnek siteler. Her biri kendi logosu, renkleri ve kategorisine uygun turlarla açılır."
        actions={
          <Link href="/admin/demolar/yeni" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand/90">
            <Plus className="h-4 w-4" />
            Yeni demo oluştur
          </Link>
        }
      />

      {error ? <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      {demos.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Firma adına göre ara" className="sm:max-w-xs" aria-label="Ara" />
          <Select value={category} onChange={(event) => setCategory(event.target.value)} className="sm:w-72" aria-label="Kategori">
            <option value="">Tüm kategoriler</option>
            {DEMO_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : demos.length === 0 ? (
        <EmptyState
          icon={<MonitorPlay className="h-5 w-5" />}
          title="Henüz demo oluşturmadınız"
          description="Bir acentaya sistemi tanıttıktan sonra logosunu ve bilgilerini alın; birkaç dakikada onun adına tam çalışan bir örnek site hazırlayın."
          action={
            <Link href="/admin/demolar/yeni" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand/90">
              <Plus className="h-4 w-4" />
              İlk demoyu oluştur
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted">Bu filtreyle eşleşen demo yok.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((demo) => (
            <Card key={demo.id}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-1.5"
                    style={demo.logoUrl ? undefined : { backgroundColor: demo.primaryColor }}
                  >
                    {demo.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={demo.logoUrl} alt="" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-2xl font-semibold text-white">{demo.name.trim().charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-dark">{demo.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant="default">{getDemoCategoryInfo(demo.categoryId)?.name ?? demo.categoryId}</Badge>
                      <span className="flex -space-x-1">
                        {[demo.primaryColor, demo.secondaryColor, demo.accentColor].map((color) => (
                          <span key={color} className="h-4 w-4 rounded-full border-2 border-white" style={{ backgroundColor: color }} />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted">
                      {[demo.city, demo.phone, demo.email].filter(Boolean).join(" · ") || "İletişim bilgisi girilmemiş"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">Oluşturuldu {formatDate(demo.createdAt)}</p>
                  </div>
                </div>

                {demo.note ? <p className="line-clamp-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted">{demo.note}</p> : null}

                <div className="flex flex-wrap gap-2">
                  <a
                    href={demoUrl(demo.slug)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand/90"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Siteyi aç
                  </a>
                  <CopyLinkButton slug={demo.slug} />
                  <Link href={`/admin/demolar/${demo.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-white px-3 text-sm font-medium text-dark hover:bg-surface">
                    <Pencil className="h-4 w-4" />
                    Düzenle
                  </Link>
                  <Button type="button" variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => setToDelete(demo)}>
                    <Trash2 className="h-4 w-4" />
                    Sil
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={toDelete !== null} onClose={() => setToDelete(null)} title="Demo silinsin mi?" description={toDelete ? `"${toDelete.name}" demosu ve bağlantısı kalıcı olarak kaldırılır; müşteriye gönderdiğiniz bağlantı açılmaz.` : undefined}>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setToDelete(null)} disabled={deleting}>
            Vazgeç
          </Button>
          <Button type="button" className="bg-rose-600 hover:bg-rose-700" onClick={() => void confirmDelete()} disabled={deleting}>
            {deleting ? "Siliniyor..." : "Evet, sil"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
