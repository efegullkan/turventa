"use client";

import { BlogPostList } from "@/components/blog/blog-post-list";
import { adminBlogApi } from "@/lib/admin-blog-api";
import { useAdminAuthContext } from "@/lib/admin-auth-context";

export default function AdminBlogPage() {
  const { token } = useAdminAuthContext();
  if (!token) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <BlogPostList
      api={adminBlogApi}
      token={token}
      basePath="/admin/blog"
      title="Kurumsal Blog"
      subtitle="TURVENTA'nın kendi pazarlama blogundaki yazıları yönetin — hiçbir acente bu içeriği göremez veya değiştiremez."
    />
  );
}
