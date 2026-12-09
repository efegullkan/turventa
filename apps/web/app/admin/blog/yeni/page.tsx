"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { BlogCategoryDTO, BlogPostDTO, BlogTagDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { BlogPostForm } from "@/components/blog/blog-post-form";
import { adminBlogApi } from "@/lib/admin-blog-api";
import { useAdminAuthContext } from "@/lib/admin-auth-context";

export default function NewAdminBlogPostPage() {
  const { token } = useAdminAuthContext();
  const router = useRouter();
  const [categories, setCategories] = useState<BlogCategoryDTO[]>([]);
  const [tags, setTags] = useState<BlogTagDTO[]>([]);

  const load = useCallback(() => {
    if (!token) return;
    Promise.all([adminBlogApi.listCategories(token), adminBlogApi.listTags(token)]).then(([c, t]) => {
      setCategories(c);
      setTags(t);
    });
  }, [token]);

  useEffect(load, [load]);

  function handleSaved(post: BlogPostDTO) {
    router.replace(`/admin/blog/${post.id}`);
  }

  if (!token) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Kurumsal Yazı" subtitle="Yazınızı kaydettikten sonra yayınlayabilir veya planlayabilirsiniz." />
      <BlogPostForm
        api={adminBlogApi}
        token={token}
        categories={categories}
        tags={tags}
        post={null}
        onSaved={handleSaved}
        onStatusChanged={() => undefined}
      />
    </div>
  );
}
