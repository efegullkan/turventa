"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Eye, EyeOff, ChevronUp, ChevronDown, Lock } from "lucide-react";
import type { WebsiteNavItemDTO, WebsiteNavItemKind } from "@turventa/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { ApiClientError } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export default function WebsiteNavigationPage() {
  const { token } = useAuthContext();
  const [items, setItems] = useState<WebsiteNavItemDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<WebsiteNavItemDTO | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WebsiteNavItemDTO | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    websiteStudioApi
      .listNavItems(token)
      .then(setItems)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Menü yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  useEffect(load, [load]);

  async function handleMove(item: WebsiteNavItemDTO, direction: "up" | "down") {
    if (!token) return;
    const index = items.findIndex((i) => i.id === item.id);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const reordered = [...items];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setItems(reordered);
    setBusyId(item.id);
    try {
      const updated = await websiteStudioApi.reorderNavItems(reordered.map((i) => i.id), token);
      setItems(updated);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Sıralama değiştirilemedi.");
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleVisibility(item: WebsiteNavItemDTO) {
    if (!token) return;
    setBusyId(item.id);
    try {
      const updated = await websiteStudioApi.setNavItemVisibility(item.id, !item.isVisible, token);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görünürlük değiştirilemedi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!token || !pendingDelete) return;
    setBusyId(pendingDelete.id);
    setError(null);
    try {
      await websiteStudioApi.deleteNavItem(pendingDelete.id, token);
      setItems((prev) => prev.filter((i) => i.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Menü öğesi silinemedi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdd(input: { label: string; kind: WebsiteNavItemKind; target: string }) {
    if (!token) return;
    const created = await websiteStudioApi.addNavItem(input, token);
    setItems((prev) => [...prev, created]);
    setShowAddModal(false);
  }

  async function handleEditSave(input: { label: string; target?: string }) {
    if (!token || !editingItem) return;
    const updated = await websiteStudioApi.updateNavItem(editingItem.id, input, token);
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    setEditingItem(null);
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Menü ve Footer Bağlantıları</CardTitle>
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4" />
            Bağlantı Ekle
          </Button>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <EmptyState title="Henüz bağlantı yok" description="Menünüze bağlantı ekleyin." />
          ) : (
            <ul className="space-y-2">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border p-3",
                    busyId === item.id && "opacity-60"
                  )}
                >
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={index === 0 || busyId === item.id}
                      onClick={() => handleMove(item, "up")}
                      className="text-muted hover:text-dark disabled:opacity-30"
                      aria-label="Yukarı taşı"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1 || busyId === item.id}
                      onClick={() => handleMove(item, "down")}
                      className="text-muted hover:text-dark disabled:opacity-30"
                      aria-label="Aşağı taşı"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-dark">{item.label}</p>
                      {item.isSystem ? (
                        <Badge variant="neutral">
                          <Lock className="h-3 w-3" />
                          Sistem
                        </Badge>
                      ) : null}
                      {!item.isVisible ? <Badge variant="neutral">Gizli</Badge> : null}
                    </div>
                    <p className="truncate text-xs text-muted">{item.target}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => handleToggleVisibility(item)} disabled={busyId === item.id} title={item.isVisible ? "Gizle" : "Göster"}>
                      {item.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setEditingItem(item)}>
                      Düzenle
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPendingDelete(item)}
                      disabled={item.isSystem}
                      title={item.isSystem ? "Sistem öğeleri silinemez" : "Sil"}
                    >
                      <Trash2 className={cn("h-4 w-4", item.isSystem ? "text-muted" : "text-rose-600")} />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AddNavItemModal open={showAddModal} onClose={() => setShowAddModal(false)} onSave={handleAdd} />
      <EditNavItemModal item={editingItem} onClose={() => setEditingItem(null)} onSave={handleEditSave} />

      <Modal open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Bağlantıyı sil" description="Bu menü bağlantısını silmek istediğinize emin misiniz?">
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setPendingDelete(null)}>
            Vazgeç
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={!!pendingDelete && busyId === pendingDelete.id}>
            Sil
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function AddNavItemModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (input: { label: string; kind: WebsiteNavItemKind; target: string }) => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<WebsiteNavItemKind>("page");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setLabel("");
      setKind("page");
      setTarget("");
      setError(null);
    }
  }, [open]);

  async function handleSubmit() {
    setIsSaving(true);
    setError(null);
    try {
      await onSave({ label, kind, target });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bağlantı eklenemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Bağlantı Ekle">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">Etiket</label>
          <Input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">Bağlantı Türü</label>
          <Select value={kind} onChange={(e) => setKind(e.target.value as WebsiteNavItemKind)}>
            <option value="page">İç Sayfa (örn: /turlar)</option>
            <option value="external">Harici Bağlantı (http(s)://)</option>
          </Select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">Hedef</label>
          <Input
            value={target}
            placeholder={kind === "page" ? "/turlar" : "https://..."}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || !label.trim() || !target.trim()}>
            {isSaving ? "Ekleniyor..." : "Ekle"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function EditNavItemModal({
  item,
  onClose,
  onSave,
}: {
  item: WebsiteNavItemDTO | null;
  onClose: () => void;
  onSave: (input: { label: string; target?: string }) => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setLabel(item.label);
      setTarget(item.target);
      setError(null);
    }
  }, [item]);

  if (!item) return null;

  async function handleSubmit() {
    setIsSaving(true);
    setError(null);
    try {
      await onSave(item!.isSystem ? { label } : { label, target });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal open={!!item} onClose={onClose} title="Bağlantıyı Düzenle">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">Etiket</label>
          <Input value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">Hedef</label>
          <Input value={target} disabled={item.isSystem} onChange={(e) => setTarget(e.target.value)} />
          {item.isSystem ? <p className="mt-1 text-xs text-muted">Sistem bağlantılarının hedefi değiştirilemez.</p> : null}
        </div>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || !label.trim()}>
            {isSaving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
