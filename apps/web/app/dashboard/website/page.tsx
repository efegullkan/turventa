"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ExternalLink, Palette, LayoutGrid, Navigation as NavigationIcon } from "lucide-react";
import type { WebsiteStudioOverviewDTO } from "@turventa/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ApiClientError } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { formatDate } from "@/lib/utils";

export default function WebsiteStudioOverviewPage() {
  const { agency, token } = useAuthContext();
  const [data, setData] = useState<WebsiteStudioOverviewDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    websiteStudioApi
      .getOverview(token)
      .then(setData)
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Veriler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  useEffect(load, [load]);

  async function handlePublish() {
    if (!token) return;
    setPublishError(null);
    setIsPublishing(true);
    try {
      await websiteStudioApi.publish(token);
      load();
    } catch (err) {
      setPublishError(err instanceof ApiClientError ? err.message : "Yayınlama başarısız oldu.");
    } finally {
      setIsPublishing(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;
  if (error || !data) return <p className="text-sm text-rose-600">{error ?? "Veriler yüklenemedi."}</p>;

  const { settings, sectionCount, missingRequirements } = data;
  const siteUrl = agency ? `/agency/${agency.slug}` : "#";
  const canPublish = missingRequirements.length === 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={settings.status === "published" ? "success" : "neutral"}>
                {settings.status === "published" ? "Yayında" : "Taslak"}
              </Badge>
              {settings.hasUnpublishedChanges ? (
                <Badge variant="warning">Yayınlanmamış değişiklikler var</Badge>
              ) : null}
              <span className="text-xs text-muted">{sectionCount} bölüm</span>
            </div>
            <div>
              <p className="text-sm text-muted">
                {settings.publishedAt
                  ? `Son yayınlanma: ${formatDate(settings.publishedAt)}`
                  : "Siteniz henüz yayınlanmadı."}
              </p>
              {settings.lastSavedAt ? (
                <p className="text-xs text-muted">Son kayıt: {formatDate(settings.lastSavedAt)}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={siteUrl} target="_blank" rel="noreferrer">
                <Button variant="outline">
                  Yayındaki Siteyi Gör
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
              <Button onClick={handlePublish} disabled={isPublishing || !canPublish}>
                {isPublishing ? "Yayınlanıyor..." : "Yayınla"}
              </Button>
            </div>
            {publishError ? <p className="text-sm text-rose-600">{publishError}</p> : null}
          </div>

          <div
            className="flex h-32 w-full max-w-xs shrink-0 items-center justify-center rounded-xl text-white sm:w-64"
            style={{ background: "linear-gradient(135deg, var(--agency-secondary, #172554), var(--agency-primary, #4F6BFF))" }}
          >
            <p className="px-4 text-center text-sm font-medium">{agency?.name ?? "Acenteniz"}</p>
          </div>
        </CardContent>
      </Card>

      {missingRequirements.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="flex gap-3 p-5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Yayınlamadan önce tamamlanması gereken içerikler var
              </p>
              <ul className="mt-2 space-y-1 text-sm text-amber-800">
                {missingRequirements.map((issue) => (
                  <li key={issue}>• {issue}</li>
                ))}
              </ul>
              <Link href="/dashboard/website/pages" className="mt-2 inline-block text-sm font-medium text-amber-900 underline">
                Sayfalara git
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="flex items-center gap-3 p-5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <p className="text-sm text-emerald-900">Tüm zorunlu içerikler tamam, siteniz yayına hazır.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <QuickLinkCard
          href="/dashboard/website/design"
          icon={<Palette className="h-5 w-5" />}
          title="Tasarım"
          description="Renkler, fontlar, buton stili ve tasarım yönü."
        />
        <QuickLinkCard
          href="/dashboard/website/pages"
          icon={<LayoutGrid className="h-5 w-5" />}
          title="Sayfalar"
          description="Ana sayfa bölümlerini ekleyin, düzenleyin, sıralayın."
        />
        <QuickLinkCard
          href="/dashboard/website/navigation"
          icon={<NavigationIcon className="h-5 w-5" />}
          title="Navigasyon"
          description="Menü ve footer bağlantılarını yönetin."
        />
      </div>
    </div>
  );
}

function QuickLinkCard({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link href={href}>
      <Card className="h-full transition-shadow hover:shadow-lifted">
        <CardContent className="space-y-2 p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-brand/10 text-brand">
            {icon}
          </span>
          <p className="text-sm font-semibold text-dark">{title}</p>
          <p className="text-xs text-muted">{description}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
