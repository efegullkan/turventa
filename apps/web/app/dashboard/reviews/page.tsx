"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Eye, EyeOff, MessageSquareReply, Star } from "lucide-react";
import type { AgencyTourReviewDTO, TourDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/public/star-rating";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { usePlanFeatures } from "@/lib/plan-access";
import { PLAN_PATH } from "@/lib/billing";
import Link from "next/link";
import { Lock } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface ReviewsResponse {
  items: AgencyTourReviewDTO[];
  total: number;
  page: number;
  pageSize: number;
  stats: { published: number; hidden: number; average: number | null };
}

const PAGE_SIZE = 20;

function ReviewRow({
  review,
  canManage,
  onChanged,
}: {
  review: AgencyTourReviewDTO;
  canManage: boolean;
  onChanged: () => void;
}) {
  const { token } = useAuthContext();
  const { isLocked, unlockingPlan, canUpgrade } = usePlanFeatures();
  const repliesLocked = isLocked("reviewReplies");
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(review.agencyReply ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(body: { status?: "published" | "hidden"; reply?: string | null }) {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.patch(`/reviews/${review.id}`, body, token);
      setReplying(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "İşlem tamamlanamadı.");
    } finally {
      setBusy(false);
    }
  }

  const hidden = review.status === "hidden";

  return (
    <Card className={hidden ? "bg-surface/60" : undefined}>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-dark">{review.tourName}</p>
            <p className="mt-0.5 text-xs text-muted">
              {review.customerName}
              {review.customerEmail ? ` · ${review.customerEmail}` : ""} · {formatDate(review.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {review.verifiedBooking ? (
              <Badge variant="success">
                <BadgeCheck className="h-3.5 w-3.5" />
                Doğrulanmış rezervasyon
              </Badge>
            ) : null}
            <Badge variant={hidden ? "neutral" : "default"}>{hidden ? "Gizli" : "Yayında"}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StarRating value={review.rating} size={18} />
          {review.title ? <span className="text-sm font-semibold text-dark">{review.title}</span> : null}
        </div>
        {review.comment ? <p className="whitespace-pre-line text-sm leading-6 text-muted">{review.comment}</p> : <p className="text-sm italic text-muted">Yorum yazılmamış, yalnızca puan verilmiş.</p>}

        {review.agencyReply && !replying ? (
          <div className="rounded-lg border-l-[3px] border-brand bg-surface p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">Yanıtınız{review.agencyRepliedAt ? ` · ${formatDate(review.agencyRepliedAt)}` : ""}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-dark">{review.agencyReply}</p>
          </div>
        ) : null}

        {replying ? (
          <div className="space-y-2">
            <Textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Müşteriye herkese açık bir yanıt yazın..."
              autoFocus
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" disabled={busy || reply.trim() === ""} onClick={() => update({ reply: reply.trim() })}>
                {busy ? "Kaydediliyor..." : "Yanıtı yayınla"}
              </Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setReplying(false)}>
                Vazgeç
              </Button>
              {review.agencyReply ? (
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => update({ reply: null })} className="text-rose-600">
                  Yanıtı kaldır
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}

        {canManage && !replying ? (
          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            {repliesLocked ? (
              canUpgrade ? (
                <Link
                  href={PLAN_PATH}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand/30 bg-brand/5 px-3 text-sm font-medium text-brand transition-colors hover:bg-brand/10"
                >
                  <Lock className="h-4 w-4" />
                  Yanıtla{unlockingPlan("reviewReplies") ? ` · ${unlockingPlan("reviewReplies")} planı` : ""}
                </Link>
              ) : (
                <span className="inline-flex h-9 items-center gap-1.5 px-1 text-sm text-muted">
                  <Lock className="h-4 w-4" />
                  Yanıt vermek planınızda yok
                </span>
              )
            ) : (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => { setReply(review.agencyReply ?? ""); setReplying(true); }}>
                <MessageSquareReply className="h-4 w-4" />
                {review.agencyReply ? "Yanıtı düzenle" : "Yanıtla"}
              </Button>
            )}
            <Button size="sm" variant="outline" disabled={busy} onClick={() => update({ status: hidden ? "published" : "hidden" })}>
              {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {hidden ? "Yayına al" : "Gizle"}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function ReviewsPage() {
  const { token, can } = useAuthContext();
  const canManage = can("tours.manage");
  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [tours, setTours] = useState<TourDTO[]>([]);
  const [status, setStatus] = useState("");
  const [rating, setRating] = useState("");
  const [tourId, setTourId] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (status) params.set("status", status);
    if (rating) params.set("rating", rating);
    if (tourId) params.set("tourId", tourId);
    try {
      setData(await apiClient.get<ReviewsResponse>(`/reviews?${params.toString()}`, token));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Değerlendirmeler yüklenemedi.");
    } finally {
      setIsLoading(false);
    }
  }, [token, page, status, rating, tourId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    apiClient.get<TourDTO[]>("/tours", token).then(setTours).catch(() => undefined);
  }, [token]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const stats = data?.stats;
  const hasAny = stats ? stats.published + stats.hidden > 0 : false;

  function filter(setter: (value: string) => void) {
    return (event: React.ChangeEvent<HTMLSelectElement>) => {
      setter(event.target.value);
      setPage(1);
    };
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Değerlendirmeler" subtitle="Müşterilerinizin turlarınıza verdiği puanları ve yorumları görün, yanıtlayın veya gizleyin." />

      {stats ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-muted">Ortalama puan</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-3xl font-bold text-dark">{stats.average !== null ? stats.average.toLocaleString("tr-TR", { minimumFractionDigits: 1 }) : "—"}</span>
                {stats.average !== null ? <StarRating value={stats.average} size={18} /> : null}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-muted">Yayında</p>
              <p className="mt-2 text-3xl font-bold text-dark">{stats.published}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-muted">Gizli</p>
              <p className="mt-2 text-3xl font-bold text-dark">{stats.hidden}</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {hasAny ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Select value={status} onChange={filter(setStatus)} className="sm:w-44" aria-label="Durum">
            <option value="">Tüm durumlar</option>
            <option value="published">Yayında</option>
            <option value="hidden">Gizli</option>
          </Select>
          <Select value={rating} onChange={filter(setRating)} className="sm:w-44" aria-label="Puan">
            <option value="">Tüm puanlar</option>
            {[5, 4, 3, 2, 1].map((stars) => (
              <option key={stars} value={stars}>
                {stars} yıldız
              </option>
            ))}
          </Select>
          <Select value={tourId} onChange={filter(setTourId)} className="sm:w-64" aria-label="Tur">
            <option value="">Tüm turlar</option>
            {tours.map((tour) => (
              <option key={tour.id} value={tour.id}>
                {tour.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}

      {error ? <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-muted">Yükleniyor...</p>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title={hasAny ? "Bu filtreyle eşleşen değerlendirme yok" : "Henüz değerlendirme yok"}
          description={hasAny ? "Filtreleri değiştirmeyi deneyin." : "Müşterileriniz web sitenizdeki tur sayfalarından puan verip yorum yazdığında burada görünür."}
        />
      ) : (
        <div className="space-y-4">
          {data.items.map((review) => (
            <ReviewRow key={review.id} review={review} canManage={canManage} onChanged={load} />
          ))}
          {totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">
                Sayfa {page} / {totalPages} · {data.total} değerlendirme
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Önceki
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Sonraki
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
