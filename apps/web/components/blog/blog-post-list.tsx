"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Search, Tag as TagIcon } from "lucide-react";
import type { BlogCategoryDTO, BlogPostStatus, BlogPostSummaryDTO, BlogTagDTO } from "@turventa/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiClientError } from "@/lib/api-client";
import type { BlogApiClient } from "@/lib/blog-api";
import { formatDate } from "@/lib/utils";
import { BlogStatusBadge } from "./blog-status-badge";

const STATUS_OPTIONS: Array<{ value: BlogPostStatus | ""; label: string }> = [
  { value: "", label: "Tüm durumlar" },
  { value: "draft", label: "Taslak" },
  { value: "scheduled", label: "Planlandı" },
  { value: "published", label: "Yayımlandı" },
  { value: "archived", label: "Arşivlendi" },
];

interface BlogPostListProps {
  api: BlogApiClient;
  token: string;
  basePath: string;
  title: string;
  subtitle: string;
}

export function BlogPostList({ api, token, basePath, title, subtitle }: BlogPostListProps) {
  const [posts, setPosts] = useState<BlogPostSummaryDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [categories, setCategories] = useState<BlogCategoryDTO[]>([]);
  const [tags, setTags] = useState<BlogTagDTO[]>([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BlogPostStatus | "">("");
  const [categoryId, setCategoryId] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showTaxonomy, setShowTaxonomy] = useState(false);

  const loadPosts = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    api
      .listPosts({ page, pageSize, search: search || undefined, status: status || undefined, categoryId: categoryId || undefined }, token)
      .then((result) => {
        setPosts(result.items);
        setTotal(result.total);
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Yazılar yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [api, token, page, search, status, categoryId]);

  const loadTaxonomy = useCallback(() => {
    if (!token) return;
    Promise.all([api.listCategories(token), api.listTags(token)]).then(([cats, tagList]) => {
      setCategories(cats);
      setTags(tagList);
    });
  }, [api, token]);

  useEffect(loadPosts, [loadPosts]);
  useEffect(loadTaxonomy, [loadTaxonomy]);

  async function handleDelete() {
    if (!token || !pendingDeleteId) return;
    setIsDeleting(true);
    try {
      await api.deletePost(pendingDeleteId, token);
      setPendingDeleteId(null);
      loadPosts();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Yazı silinemedi.");
    } finally {
      setIsDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-dark sm:text-2xl">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" onClick={() => setShowTaxonomy(true)}>
            <TagIcon className="h-4 w-4" />
            Kategoriler &amp; Etiketler
          </Button>
          <Link href={`${basePath}/yeni`}>
            <Button>
              <Plus className="h-4 w-4" />
              Yeni Yazı
            </Button>
          </Link>
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              className="pl-9"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Başlık veya özette ara..."
            />
          </div>
          <Select
            className="max-w-[180px]"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as BlogPostStatus | "");
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Select
            className="max-w-[200px]"
            value={categoryId}
            onChange={(e) => {
              setPage(1);
              setCategoryId(e.target.value);
            }}
          >
            <option value="">Tüm kategoriler</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : posts.length === 0 ? (
        <EmptyState
          title="Henüz yazı yok"
          description="İlk blog yazınızı oluşturarak başlayın."
          action={
            <Link href={`${basePath}/yeni`}>
              <Button>Yeni Yazı</Button>
            </Link>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Başlık</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead>Güncellenme</TableHead>
              <TableHead className="text-right">İşlemler</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell>
                  <Link href={`${basePath}/${post.id}`} className="font-medium text-dark hover:text-brand">
                    {post.title}
                  </Link>
                  {post.excerpt ? <p className="mt-0.5 line-clamp-1 text-xs text-muted">{post.excerpt}</p> : null}
                </TableCell>
                <TableCell>{post.category ? post.category.name : <span className="text-muted">—</span>}</TableCell>
                <TableCell>
                  <BlogStatusBadge status={post.status} />
                </TableCell>
                <TableCell className="text-muted">{formatDate(post.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`${basePath}/${post.id}`}>
                      <Button variant="outline" size="sm">
                        Düzenle
                      </Button>
                    </Link>
                    <Button variant="ghost" size="icon" onClick={() => setPendingDeleteId(post.id)} title="Sil">
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Önceki
          </Button>
          <span className="text-sm text-muted">
            Sayfa {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Sonraki
          </Button>
        </div>
      ) : null}

      <Modal open={!!pendingDeleteId} onClose={() => setPendingDeleteId(null)} title="Yazıyı sil" description="Bu yazıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.">
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setPendingDeleteId(null)}>
            Vazgeç
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
            Sil
          </Button>
        </div>
      </Modal>

      <TaxonomyModal
        open={showTaxonomy}
        onClose={() => setShowTaxonomy(false)}
        api={api}
        token={token}
        categories={categories}
        tags={tags}
        onChanged={loadTaxonomy}
      />
    </div>
  );
}

function TaxonomyModal({
  open,
  onClose,
  api,
  token,
  categories,
  tags,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  api: BlogApiClient;
  token: string;
  categories: BlogCategoryDTO[];
  tags: BlogTagDTO[];
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<"categories" | "tags">("categories");
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function addCategory() {
    if (!newName.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await api.createCategory({ name: newName.trim(), description: null }, token);
      setNewName("");
      onChanged();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kategori eklenemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function addTag() {
    if (!newName.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await api.createTag({ name: newName.trim() }, token);
      setNewName("");
      onChanged();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Etiket eklenemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeCategory(id: string) {
    setError(null);
    try {
      await api.deleteCategory(id, token);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kategori silinemedi.");
    }
  }

  async function removeTag(id: string) {
    setError(null);
    try {
      await api.deleteTag(id, token);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Etiket silinemedi.");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Kategoriler ve Etiketler">
      <div className="space-y-4">
        <div className="flex gap-1 rounded-md bg-surface p-1">
          <button
            type="button"
            onClick={() => setTab("categories")}
            className={`flex-1 rounded px-3 py-1.5 text-sm font-medium ${tab === "categories" ? "bg-white text-dark shadow-subtle" : "text-muted"}`}
          >
            Kategoriler
          </button>
          <button
            type="button"
            onClick={() => setTab("tags")}
            className={`flex-1 rounded px-3 py-1.5 text-sm font-medium ${tab === "tags" ? "bg-white text-dark shadow-subtle" : "text-muted"}`}
          >
            Etiketler
          </button>
        </div>

        <div className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={tab === "categories" ? "Yeni kategori adı" : "Yeni etiket adı"}
          />
          <Button onClick={tab === "categories" ? addCategory : addTag} disabled={isSaving || !newName.trim()}>
            Ekle
          </Button>
        </div>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}

        <div className="max-h-64 space-y-1.5 overflow-y-auto">
          {tab === "categories"
            ? categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <span className="text-sm text-dark">
                    {c.name} <span className="text-xs text-muted">({c.postCount} yazı)</span>
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => removeCategory(c.id)}>
                    <Trash2 className="h-4 w-4 text-rose-600" />
                  </Button>
                </div>
              ))
            : tags.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <span className="text-sm text-dark">
                    {t.name} <span className="text-xs text-muted">({t.postCount} yazı)</span>
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => removeTag(t.id)}>
                    <Trash2 className="h-4 w-4 text-rose-600" />
                  </Button>
                </div>
              ))}
          {(tab === "categories" ? categories : tags).length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">Henüz eklenmedi.</p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
