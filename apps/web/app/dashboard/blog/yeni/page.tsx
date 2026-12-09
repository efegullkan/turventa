"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { BlogCategoryDTO, BlogPostDTO, BlogTagDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { BlogPostForm } from "@/components/blog/blog-post-form";
import { blogApi } from "@/lib/blog-api";
import { useAuthContext } from "@/lib/auth-context";
import { LockedFeature } from "@/components/billing/upgrade-nudges";
import { usePlanFeatures } from "@/lib/plan-access";

export default function NewBlogPostPage() {
  const { isLocked } = usePlanFeatures();
  if (isLocked("blog")) {
    return (
      <LockedFeature
        feature="blog"
        title="Blog yönetimi mevcut planınızda yok"
        description="Yeni yazı oluşturmak için planınızı yükseltin."
      />
    );
  }
  return <NewBlogPostEditor />;
}

function NewBlogPostEditor() {
  const { token } = useAuthContext();
  const router = useRouter();
  const [categories, setCategories] = useState<BlogCategoryDTO[]>([]);
  const [tags, setTags] = useState<BlogTagDTO[]>([]);

  const load = useCallback(() => {
    if (!token) return;
    Promise.all([blogApi.listCategories(token), blogApi.listTags(token)]).then(([c, t]) => {
      setCategories(c);
      setTags(t);
    });
  }, [token]);

  useEffect(load, [load]);

  function handleSaved(post: BlogPostDTO) {
    router.replace(`/dashboard/blog/${post.id}`);
  }

  if (!token) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Yazı" subtitle="Yazınızı kaydettikten sonra yayınlayabilir veya planlayabilirsiniz." />
      <BlogPostForm
        api={blogApi}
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
