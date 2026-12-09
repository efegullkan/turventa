"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import type { BlogCategoryDTO, BlogPostDTO, BlogTagDTO } from "@turventa/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { BlogApiClient, BlogPostInput } from "@/lib/blog-api";
import { BlogStatusBadge } from "./blog-status-badge";
import { MarkdownEditor } from "./markdown-editor";

interface BlogPostFormProps {
  api: BlogApiClient;
  token: string;
  categories: BlogCategoryDTO[];
  tags: BlogTagDTO[];
  post: BlogPostDTO | null;
  onSaved: (post: BlogPostDTO) => void;
  onStatusChanged: (post: BlogPostDTO) => void;
}

function emptyInput(): BlogPostInput {
  return {
    title: "",
    slug: "",
    excerpt: null,
    body: "",
    coverImageUrl: null,
    coverImageAlt: null,
    seoTitle: null,
    seoDescription: null,
    categoryId: null,
    tagIds: [],
  };
}

function toInput(post: BlogPostDTO): BlogPostInput {
  return {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    body: post.body,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    categoryId: post.category?.id ?? null,
    tagIds: post.tags.map((t) => t.id),
  };
}

export function BlogPostForm({ api, token, categories, tags, post, onSaved, onStatusChanged }: BlogPostFormProps) {
  const [form, setForm] = useState<BlogPostInput>(post ? toInput(post) : emptyInput());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduleValue, setScheduleValue] = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    if (post) setForm(toInput(post));
  }, [post]);

  function update<K extends keyof BlogPostInput>(key: K, value: BlogPostInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedMessage(null);
  }

  function toggleTag(id: string) {
    update("tagIds", form.tagIds.includes(id) ? form.tagIds.filter((t) => t !== id) : [...form.tagIds, id]);
  }

  async function handleCoverUpload(file: File) {
    setIsUploadingCover(true);
    setError(null);
    try {
      const url = await apiClient.upload(file, token);
      update("coverImageUrl", url);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploadingCover(false);
    }
  }

  async function handleSave() {
    if (!form.title.trim()) {
      setError("Başlık zorunludur.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const saved = post ? await api.updatePost(post.id, form, token) : await api.createPost(form, token);
      setSavedMessage("Yazı kaydedildi.");
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function runTransition(action: (id: string, token: string) => Promise<BlogPostDTO>) {
    if (!post) return;
    setIsTransitioning(true);
    setStatusError(null);
    try {
      const updated = await action(post.id, token);
      onStatusChanged(updated);
    } catch (err) {
      setStatusError(err instanceof ApiClientError ? err.message : "İşlem başarısız oldu.");
    } finally {
      setIsTransitioning(false);
    }
  }

  async function handleSchedule() {
    if (!post || !scheduleValue) return;
    setIsTransitioning(true);
    setStatusError(null);
    try {
      const updated = await api.schedulePost(post.id, new Date(scheduleValue).toISOString(), token);
      onStatusChanged(updated);
      setShowScheduler(false);
    } catch (err) {
      setStatusError(err instanceof ApiClientError ? err.message : "Planlanamadı.");
    } finally {
      setIsTransitioning(false);
    }
  }

  return (
    <div className="space-y-6">
      {post ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <BlogStatusBadge status={post.status} />
              {post.publishedAt ? (
                <span className="text-xs text-muted">
                  {post.status === "scheduled" ? "Planlanan: " : "Yayın tarihi: "}
                  {new Date(post.publishedAt).toLocaleString("tr-TR")}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {post.status === "draft" ? (
                <>
                  <Button size="sm" onClick={() => runTransition(api.publishPost)} disabled={isTransitioning}>
                    Yayınla
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowScheduler((v) => !v)} disabled={isTransitioning}>
                    Planla
                  </Button>
                </>
              ) : null}
              {post.status === "scheduled" ? (
                <>
                  <Button size="sm" onClick={() => runTransition(api.publishPost)} disabled={isTransitioning}>
                    Hemen Yayınla
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => runTransition(api.unpublishPost)} disabled={isTransitioning}>
                    Taslağa Al
                  </Button>
                </>
              ) : null}
              {post.status === "published" ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => runTransition(api.unpublishPost)} disabled={isTransitioning}>
                    Yayından Kaldır
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => runTransition(api.archivePost)} disabled={isTransitioning}>
                    Arşivle
                  </Button>
                </>
              ) : null}
              {post.status === "archived" ? (
                <Button size="sm" variant="outline" onClick={() => runTransition(api.restorePost)} disabled={isTransitioning}>
                  Taslağa Geri Yükle
                </Button>
              ) : null}
            </div>
            {showScheduler ? (
              <div className="flex w-full items-center gap-2 border-t border-border pt-3">
                <Input
                  type="datetime-local"
                  value={scheduleValue}
                  onChange={(e) => setScheduleValue(e.target.value)}
                  className="max-w-xs"
                />
                <Button size="sm" onClick={handleSchedule} disabled={isTransitioning || !scheduleValue}>
                  Planlamayı Onayla
                </Button>
              </div>
            ) : null}
            {statusError ? <p className="w-full text-sm text-rose-600">{statusError}</p> : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Başlık</label>
            <Input value={form.title} maxLength={200} onChange={(e) => update("title", e.target.value)} placeholder="Yazı başlığı" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Bağlantı (slug)</label>
            <Input
              value={form.slug ?? ""}
              onChange={(e) => update("slug", e.target.value)}
              placeholder="Boş bırakılırsa başlıktan otomatik oluşturulur"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">Kısa Özet</label>
            <Textarea
              value={form.excerpt ?? ""}
              maxLength={500}
              onChange={(e) => update("excerpt", e.target.value || null)}
              placeholder="Yazı listesinde görünecek kısa özet"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-dark">Kapak Görseli</p>
            <div className="flex items-center gap-3">
              {form.coverImageUrl ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.coverImageUrl} alt="" className="h-20 w-32 rounded-lg border border-border object-cover" />
                  <button
                    type="button"
                    onClick={() => update("coverImageUrl", null)}
                    aria-label="Kapak görselini kaldır"
                    className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-dark/80 text-white hover:bg-dark"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <label className="flex h-20 w-32 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border bg-surface text-muted hover:border-brand/40">
                  <ImagePlus className="h-5 w-5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploadingCover}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) handleCoverUpload(file);
                    }}
                  />
                </label>
              )}
              {isUploadingCover ? <span className="text-xs text-muted">Yükleniyor...</span> : null}
            </div>
            {form.coverImageUrl ? (
              <Input
                className="mt-2"
                value={form.coverImageAlt ?? ""}
                maxLength={200}
                onChange={(e) => update("coverImageAlt", e.target.value || null)}
                placeholder="Görsel alternatif metni"
              />
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-dark">Kategori</label>
              <Select value={form.categoryId ?? ""} onChange={(e) => update("categoryId", e.target.value || null)}>
                <option value="">Kategori yok</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-dark">Etiketler</label>
              {tags.length === 0 ? (
                <p className="text-xs text-muted">Henüz etiket eklenmedi.</p>
              ) : (
                <div className="flex max-h-24 flex-wrap gap-2 overflow-y-auto rounded-md border border-border p-2">
                  {tags.map((tag) => (
                    <label
                      key={tag.id}
                      className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-dark hover:border-brand/40"
                    >
                      <input type="checkbox" checked={form.tagIds.includes(tag.id)} onChange={() => toggleTag(tag.id)} />
                      {tag.name}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>İçerik</CardTitle>
        </CardHeader>
        <CardContent>
          <MarkdownEditor value={form.body} onChange={(v) => update("body", v)} token={token} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SEO Ayarları</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">SEO Başlığı</label>
            <Input value={form.seoTitle ?? ""} maxLength={70} onChange={(e) => update("seoTitle", e.target.value || null)} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-dark">SEO Açıklaması</label>
            <Textarea
              value={form.seoDescription ?? ""}
              maxLength={200}
              onChange={(e) => update("seoDescription", e.target.value || null)}
            />
          </div>
        </CardContent>
      </Card>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border border-border bg-white/95 p-4 shadow-lifted backdrop-blur">
        {savedMessage ? <p className="text-sm text-emerald-600">{savedMessage}</p> : null}
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Kaydediliyor..." : "Kaydet"}
        </Button>
      </div>
    </div>
  );
}
