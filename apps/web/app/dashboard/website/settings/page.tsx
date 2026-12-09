"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import type { AssetDTO, StorageStatusDTO } from "@turventa/shared";
import { UsageMeter } from "@/components/billing/usage-meter";
import { usagePercent } from "@/lib/billing";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { formatBytes, formatDate } from "@/lib/utils";

export default function WebsiteMediaLibraryPage() {
  const { token } = useAuthContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<AssetDTO[]>([]);
  const [storage, setStorage] = useState<StorageStatusDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [editingAsset, setEditingAsset] = useState<AssetDTO | null>(null);
  const [altText, setAltText] = useState("");
  const [isSavingAlt, setIsSavingAlt] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<AssetDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadStorage = useCallback(() => {
    if (!token) return;
    apiClient
      .get<StorageStatusDTO>("/uploads/usage", token)
      .then(setStorage)
      .catch(() => undefined);
  }, [token]);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    loadStorage();
    websiteStudioApi
      .listAssets(token)
      .then(setAssets)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Medya kütüphanesi yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, loadStorage]);

  useEffect(load, [load]);

  async function handleUpload(file: File) {
    if (!token) return;
    setIsUploading(true);
    setError(null);
    try {
      await apiClient.upload(file, token);
      load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploading(false);
    }
  }

  function openEdit(asset: AssetDTO) {
    setEditingAsset(asset);
    setAltText(asset.altText ?? "");
  }

  async function handleSaveAlt() {
    if (!token || !editingAsset) return;
    setIsSavingAlt(true);
    try {
      const updated = await websiteStudioApi.updateAsset(editingAsset.id, altText.trim() || null, token);
      setAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setEditingAsset(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSavingAlt(false);
    }
  }

  async function handleDelete() {
    if (!token || !pendingDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await websiteStudioApi.deleteAsset(pendingDelete.id, token);
      setAssets((prev) => prev.filter((a) => a.id !== pendingDelete.id));
      setPendingDelete(null);
      loadStorage();
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : "Görsel silinemedi.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      {storage ? (
        <Card>
          <CardContent className="space-y-2 p-5">
            <UsageMeter label="Depolama alanı" used={storage.usedBytes} limit={storage.limitBytes} formatValue={formatBytes} />
            {(usagePercent(storage.usedBytes, storage.limitBytes) ?? 0) >= 80 ? (
              <p className="text-xs text-amber-700">
                {(usagePercent(storage.usedBytes, storage.limitBytes) ?? 0) >= 100 ? "Depolama alanınız doldu; yeni görsel yükleyemezsiniz. " : "Depolama alanınız dolmak üzere. "}
                Kullanmadığınız görselleri silerek yer açabilir ya da daha fazla alan için Turventa ile iletişime geçebilirsiniz.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Medya Kütüphanesi</CardTitle>
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              disabled={isUploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) handleUpload(file);
              }}
            />
            <Button size="sm" type="button" disabled={isUploading} onClick={() => fileInputRef.current?.click()}>
              <ImagePlus className="h-4 w-4" />
              {isUploading ? "Yükleniyor..." : "Görsel Yükle"}
            </Button>
          </>
        </CardHeader>
        <CardContent>
          {assets.length === 0 ? (
            <EmptyState title="Henüz görsel yüklenmedi" description="Tasarım ve bölüm görsellerinde kullanılan tüm görseller burada listelenir." />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {assets.map((asset) => (
                <div key={asset.id} className="group relative overflow-hidden rounded-lg border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.url} alt={asset.altText ?? asset.fileName} className="aspect-square w-full object-cover" />
                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-dark">{asset.fileName}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <Badge variant={asset.usageCount > 0 ? "success" : "neutral"}>
                        {asset.usageCount > 0 ? `${asset.usageCount} yerde kullanılıyor` : "Kullanılmıyor"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted">{formatBytes(asset.sizeBytes)} · {formatDate(asset.createdAt)}</p>
                    <div className="mt-2 flex gap-1.5">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(asset)}>
                        Düzenle
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setDeleteError(null);
                          setPendingDelete(asset);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={!!editingAsset} onClose={() => setEditingAsset(null)} title="Görseli Düzenle">
        {editingAsset ? (
          <div className="space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={editingAsset.url} alt={editingAsset.altText ?? editingAsset.fileName} className="h-40 w-full rounded-lg object-cover" />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-dark">Alternatif Metin (SEO ve erişilebilirlik için)</label>
              <Input value={altText} maxLength={150} onChange={(e) => setAltText(e.target.value)} />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditingAsset(null)}>
                Vazgeç
              </Button>
              <Button onClick={handleSaveAlt} disabled={isSavingAlt}>
                {isSavingAlt ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Görseli sil" description="Bu görseli medya kütüphanesinden silmek istediğinize emin misiniz?">
        <div className="space-y-3">
          {deleteError ? <p className="text-sm text-rose-600">{deleteError}</p> : null}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Vazgeç
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
              Sil
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
