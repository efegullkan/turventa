"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { BlogCategoryDTO, BlogPostDTO, BlogTagDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { BlogPostForm } from "@/components/blog/blog-post-form";
import { ApiClientError } from "@/lib/api-client";
import { blogApi } from "@/lib/blog-api";
import { useAuthContext } from "@/lib/auth-context";

export default function EditBlogPostPage() {
  const { token } = useAuthContext();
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
    Promise.all([blogApi.getPost(postId, token), blogApi.listCategories(token), blogApi.listTags(token)])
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
        subtitle="Yazınızı düzenleyin, yayın durumunu değiştirin."
        actions={
          <button type="button" onClick={() => router.push("/dashboard/blog")} className="text-sm text-muted hover:text-dark">
            ← Tüm yazılar
          </button>
        }
      />
      <BlogPostForm
        api={blogApi}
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
