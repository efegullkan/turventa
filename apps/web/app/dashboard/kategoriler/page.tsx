"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import type { TourCategoryDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

export default function TourCategoriesPage() {
  const { token, can } = useAuthContext();
  const canManage = can("tours.manage");
  const [categories, setCategories] = useState<TourCategoryDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<TourCategoryDTO | null>(null);
  const [reassignToId, setReassignToId] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    setIsLoading(true);
    apiClient
      .get<TourCategoryDTO[]>("/tour-categories", token)
      .then(setCategories)
      .catch((err) => setLoadError(err instanceof ApiClientError ? err.message : "Kategoriler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }

  useEffect(load, [token]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !newName.trim()) return;
    setCreateError(null);
    setIsCreating(true);
    try {
      await apiClient.post("/tour-categories", { name: newName.trim() }, token);
      setNewName("");
      load();
    } catch (err) {
      setCreateError(err instanceof ApiClientError ? err.message : "Kategori eklenemedi.");
    } finally {
      setIsCreating(false);
    }
  }

  function startEditing(category: TourCategoryDTO) {
    setEditingId(category.id);
    setEditingName(category.name);
    setEditError(null);
  }

  async function handleRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !editingId || !editingName.trim()) return;
    setEditError(null);
    setIsSaving(true);
    try {
      await apiClient.patch(`/tour-categories/${editingId}`, { name: editingName.trim() }, token);
      setEditingId(null);
      load();
    } catch (err) {
      setEditError(err instanceof ApiClientError ? err.message : "Kategori güncellenemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  function openDeleteModal(category: TourCategoryDTO) {
    setPendingDelete(category);
    setReassignToId("");
    setDeleteError(null);
  }

  async function confirmDelete() {
    if (!token || !pendingDelete) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await apiClient.delete(
        `/tour-categories/${pendingDelete.id}`,
        token,
        reassignToId ? { reassignToCategoryId: reassignToId } : undefined
      );
      setPendingDelete(null);
      load();
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : "Kategori silinemedi.");
    } finally {
      setIsDeleting(false);
    }
  }

  const otherCategories = categories.filter((c) => c.id !== pendingDelete?.id);
  const canDeleteLast = categories.length > 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tur Kategorileri"
        subtitle="Turlarınızı sınıflandırmak için kullandığınız kategorileri yönetin."
      />

      {canManage ? (
      <Card>
        <CardContent className="p-5">
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="newCategoryName" className="mb-1.5 block text-sm font-medium text-dark">
                Yeni Kategori
              </label>
              <Input
                id="newCategoryName"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Örn. Kayak Turları"
                required
              />
            </div>
            <Button type="submit" disabled={isCreating}>
              <Plus className="h-4 w-4" />
              {isCreating ? "Ekleniyor..." : "Ekle"}
            </Button>
          </form>
          {createError ? <p className="mt-2 text-sm text-rose-600">{createError}</p> : null}
        </CardContent>
      </Card>
      ) : null}

      {loadError ? <p className="text-sm text-rose-600">{loadError}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : (
        <div className="space-y-2.5">
          {categories.map((category) => (
            <Card key={category.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                {editingId === category.id ? (
                  <form onSubmit={handleRename} className="flex flex-1 items-center gap-2">
                    <Input
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value)}
                      autoFocus
                      required
                    />
                    <Button type="submit" size="sm" disabled={isSaving}>
                      {isSaving ? "Kaydediliyor..." : "Kaydet"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setEditingId(null)} disabled={isSaving}>
                      Vazgeç
                    </Button>
                  </form>
                ) : (
                  <>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <p className="truncate text-sm font-medium text-dark">{category.name}</p>
                      <Badge variant="neutral">{category.tourCount} tur</Badge>
                    </div>
                    {canManage ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEditing(category)}
                        aria-label="Düzenle"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-dark"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(category)}
                        disabled={!canDeleteLast}
                        title={!canDeleteLast ? "En az bir kategori kalmalıdır" : "Sil"}
                        aria-label="Sil"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    ) : null}
                  </>
                )}
              </CardContent>
              {editingId === category.id && editError ? (
                <CardContent className="pt-0">
                  <p className="text-sm text-rose-600">{editError}</p>
                </CardContent>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={`"${pendingDelete?.name ?? ""}" kategorisini sil`}
      >
        {pendingDelete && pendingDelete.tourCount > 0 ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Bu kategoriye bağlı <strong>{pendingDelete.tourCount} tur</strong> var. Silmeden önce bu
                turların hangi kategoriye taşınacağını seçmelisiniz.
              </p>
            </div>
            <div>
              <label htmlFor="reassignTo" className="mb-1.5 block text-sm font-medium text-dark">
                Turlar şu kategoriye taşınacak
              </label>
              <Select id="reassignTo" value={reassignToId} onChange={(event) => setReassignToId(event.target.value)} required>
                <option value="" disabled>
                  Kategori seçin
                </option>
                {otherCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Bu kategoriyi silmek istediğinize emin misiniz?</p>
        )}

        {deleteError ? <p className="mt-3 text-sm text-rose-600">{deleteError}</p> : null}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={isDeleting}>
            Vazgeç
          </Button>
          <Button
            onClick={confirmDelete}
            disabled={isDeleting || (!!pendingDelete && pendingDelete.tourCount > 0 && !reassignToId)}
            className="bg-rose-600 hover:bg-rose-600/90"
          >
            {isDeleting ? "Siliniyor..." : "Sil"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
