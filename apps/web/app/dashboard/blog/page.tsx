"use client";

import { BlogPostList } from "@/components/blog/blog-post-list";
import { LimitNudge, LockedFeature } from "@/components/billing/upgrade-nudges";
import { PageHeader } from "@/components/layout/page-header";
import { usePlanFeatures } from "@/lib/plan-access";
import { blogApi } from "@/lib/blog-api";
import { useAuthContext } from "@/lib/auth-context";

export default function DashboardBlogPage() {
  const { token } = useAuthContext();
  const { isLocked } = usePlanFeatures();
  if (!token) return <p className="text-sm text-muted">Yükleniyor...</p>;

  if (isLocked("blog")) {
    return (
      <div className="space-y-6">
        <PageHeader title="Blog" subtitle="Acentenizin herkese açık web sitesindeki blog yazılarını yönetin." />
        <LockedFeature
          feature="blog"
          title="Blog yönetimi mevcut planınızda yok"
          description="Gezi rehberleri ve rota yazılarıyla sitenizin Google'da bulunmasını sağlayın; müşterilerinize güven verin."
          bullets={[
            "Yazıları taslak olarak hazırlayın, zamanlayın, yayınlayın",
            "Kategori ve etiketlerle içeriği düzenleyin",
            "Her yazı için arama motoru başlığı ve açıklaması",
            "Daha önce yayınladığınız yazılar sitenizde görünmeye devam eder",
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <LimitNudge kind="blog" />
      <BlogPostList
        api={blogApi}
        token={token}
        basePath="/dashboard/blog"
        title="Blog"
        subtitle="Acentenizin herkese açık web sitesindeki blog yazılarını yönetin."
      />
    </div>
  );
}
