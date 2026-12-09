"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { BlogCategoryDTO, BlogPostDTO, BlogTagDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { BlogPostForm } from "@/components/blog/blog-post-form";
import { ApiClientError } from "@/lib/api-client";
import { adminBlogApi } from "@/lib/admin-blog-api";
import { useAdminAuthContext } from "@/lib/admin-auth-context";

export default function EditAdminBlogPostPage() {
  const { token } = useAdminAuthContext();
  const router = useRouter();
  const params = useParams<{ postId: string }>();
  const postId = params.postId;

  const [post, setPost] = useState<BlogPostDTO | null>(null);
  const [categories, setCategories] = useState<BlogCategoryDTO[]>([]);
  const [tags, setTags] = useState<BlogTagDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    Promise.all([adminBlogApi.getPost(postId, token), adminBlogApi.listCategories(token), adminBlogApi.listTags(token)])
      .then(([p, c, t]) => {
        setPost(p);
        setCategories(c);
        setTags(t);
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Yazı yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token, postId]);

  useEffect(load, [load]);

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;
  if (error || !post) return <p className="text-sm text-rose-600">{error ?? "Yazı bulunamadı."}</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title={post.title}
        subtitle="Yazıyı düzenleyin, yayın durumunu değiştirin."
        actions={
          <button type="button" onClick={() => router.push("/admin/blog")} className="text-sm text-muted hover:text-dark">
            ← Tüm yazılar
          </button>
        }
      />
      <BlogPostForm
        api={adminBlogApi}
        token={token!}
        categories={categories}
        tags={tags}
        post={post}
        onSaved={setPost}
        onStatusChanged={setPost}
      />
    </div>
  );
}
