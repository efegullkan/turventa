"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, CheckCircle2, Loader2, MessageSquareText, PenLine, Star } from "lucide-react";
import type { OwnTourReviewDTO, PublicTourReviewDTO, TourReviewsPageDTO } from "@turventa/shared";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useCustomerAuth } from "@/lib/customer-auth-context";
import { isDemoSlug } from "@/lib/demo/constants";
import { StarInput, StarRating } from "./star-rating";

interface TourReviewsProps {
  agencySlug: string;
  tourSlug: string;
  initial: TourReviewsPageDTO;
}

const MAX_TITLE = 120;
const MAX_COMMENT = 2000;

function formatReviewDate(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

function ReviewCard({ review }: { review: PublicTourReviewDTO }) {
  return (
    <article className="border border-border bg-white p-5 sm:p-6" style={{ borderRadius: "var(--radius-card)" }}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 14%, white)", color: "var(--agency-primary)" }}
        >
          {review.authorName.charAt(0).toLocaleUpperCase("tr")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-dark">{review.authorName}</p>
          <p className="whitespace-nowrap text-xs text-muted">{formatReviewDate(review.createdAt)}</p>
        </div>
        {review.verifiedBooking ? (
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 max-sm:order-last max-sm:basis-full">
            <BadgeCheck className="h-3.5 w-3.5" />
            Doğrulanmış rezervasyon
          </span>
        ) : null}
      </header>

      <div className="mt-4 flex items-center gap-2">
        <StarRating value={review.rating} size={16} />
        {review.title ? <h3 className="text-base font-semibold text-dark">{review.title}</h3> : null}
      </div>
      {review.comment ? <p className="mt-2 whitespace-pre-line text-[15px] leading-7 text-muted">{review.comment}</p> : null}

      {review.agencyReply ? (
        <div className="mt-4 rounded-lg bg-surface p-4" style={{ borderLeft: "3px solid var(--agency-primary)" }}>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--agency-primary)" }}>
            <MessageSquareText className="h-3.5 w-3.5" />
            Acentenin yanıtı
            {review.agencyRepliedAt ? <span className="font-normal normal-case text-muted">· {formatReviewDate(review.agencyRepliedAt)}</span> : null}
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-dark">{review.agencyReply}</p>
        </div>
      ) : null}
    </article>
  );
}

export function TourReviews({ agencySlug, tourSlug, initial }: TourReviewsProps) {
  const isDemo = isDemoSlug(agencySlug);
  const { customer, token, isLoading: authLoading } = useCustomerAuth();
  const baseUrl = `/public/agencies/${agencySlug}/tours/${tourSlug}/reviews`;

  const [data, setData] = useState(initial);
  const [own, setOwn] = useState<OwnTourReviewDTO | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOwn = useCallback(async () => {
    if (!token || isDemo) return;
    try {
      const mine = await apiClient.get<OwnTourReviewDTO | null>(`${baseUrl}/mine`, token);
      setOwn(mine);
    } catch {
      setOwn(null);
    }
  }, [token, isDemo, baseUrl]);

  useEffect(() => {
    void loadOwn();
  }, [loadOwn]);

  const reload = useCallback(async () => {
    try {
      setData(await apiClient.get<TourReviewsPageDTO>(baseUrl));
    } catch {
      // The list stays as it was; the review itself was saved.
    }
  }, [baseUrl]);

  function openForm() {
    setError(null);
    setNotice(null);
    setRating(own?.rating ?? 0);
    setTitle(own?.title ?? "");
    setComment(own?.comment ?? "");
    setFormOpen(true);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1) {
      setError("Lütfen yıldız vererek puanınızı seçin.");
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      if (isDemo) {
        // The showcase site never stores anything.
        await new Promise((resolve) => setTimeout(resolve, 600));
        setNotice("Demo modu: Bu örnek sitede değerlendirmeniz kaydedilmez. Gerçek bir acente sitesinde burada yayınlanırdı.");
      } else {
        await apiClient.post(baseUrl, { rating, title: title.trim() || null, comment: comment.trim() || null }, token ?? undefined);
        await Promise.all([reload(), loadOwn()]);
        setNotice(own ? "Değerlendirmeniz güncellendi." : "Teşekkürler! Değerlendirmeniz yayınlandı.");
      }
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Değerlendirme gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setIsSaving(false);
    }
  }

  async function loadMore() {
    setIsLoadingMore(true);
    try {
      const next = await apiClient.get<TourReviewsPageDTO>(`${baseUrl}?page=${data.page + 1}`);
      setData((current) => ({ ...next, items: [...current.items, ...next.items] }));
    } finally {
      setIsLoadingMore(false);
    }
  }

  const { summary } = data;
  const hasReviews = summary.count > 0;
  const loginHref = `/agency/${agencySlug}/giris?redirect=${encodeURIComponent(`/agency/${agencySlug}/turlar/${tourSlug}#degerlendirmeler`)}`;
  const canWrite = isDemo || Boolean(customer);

  const cta = formOpen ? null : canWrite ? (
    <button
      type="button"
      onClick={openForm}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white shadow-sm transition-transform hover:scale-[1.03]"
      style={{ backgroundColor: "var(--agency-primary)" }}
    >
      <PenLine className="h-4 w-4" />
      {own ? "Değerlendirmemi düzenle" : "Değerlendirme yaz"}
    </button>
  ) : (
    <Link
      href={loginHref}
      aria-disabled={authLoading}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-6 text-sm font-semibold transition-colors hover:bg-surface"
      style={{ borderColor: "var(--agency-primary)", color: "var(--agency-primary)" }}
    >
      <PenLine className="h-4 w-4" />
      Giriş yapıp değerlendir
    </Link>
  );

  return (
    <section id="degerlendirmeler" data-sharp className="scroll-mt-40">
      <h2 className="text-2xl font-semibold text-dark">Değerlendirmeler</h2>
      {isDemo ? <p className="mt-2 text-xs text-amber-700">Bu örnek sitedeki yorumlar tanıtım amacıyla hazırlanmıştır.</p> : null}

      {hasReviews ? (
        <div className="mt-5 grid gap-6 border border-border bg-white p-5 sm:p-6 md:grid-cols-[170px_1fr_auto] md:items-center md:gap-8" style={{ borderRadius: "var(--radius-card)" }}>
          <div>
            <p className="text-5xl font-bold tracking-tight text-dark">{summary.average?.toLocaleString("tr-TR", { minimumFractionDigits: 1 })}</p>
            <StarRating value={summary.average ?? 0} size={20} className="mt-2" />
            <p className="mt-1.5 text-sm text-muted">{summary.count} değerlendirme</p>
          </div>

          <ul className="space-y-1.5" aria-label="Puan dağılımı">
            {([5, 4, 3, 2, 1] as const).map((stars) => {
              const count = summary.distribution[stars];
              const percent = summary.count > 0 ? (count / summary.count) * 100 : 0;
              return (
                <li key={stars} className="flex items-center gap-3 text-sm">
                  <span className="flex w-8 shrink-0 items-center gap-0.5 font-medium text-dark">
                    {stars}
                    <Star width={12} height={12} fill="currentColor" strokeWidth={0} style={{ color: "#F5A524" }} />
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                    <span className="block h-full rounded-full" style={{ width: `${percent}%`, backgroundColor: "#F5A524" }} />
                  </span>
                  <span className="w-6 shrink-0 text-right tabular-nums text-muted">{count}</span>
                </li>
              );
            })}
          </ul>

          {cta ? <div className="md:justify-self-end">{cta}</div> : null}
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center border border-dashed border-border bg-white px-6 py-10 text-center" style={{ borderRadius: "var(--radius-card)" }}>
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)", color: "var(--agency-primary)" }}
          >
            <Star className="h-6 w-6" />
          </span>
          <p className="mt-4 text-base font-semibold text-dark">Henüz değerlendirme yok</p>
          <p className="mt-1 max-w-sm text-sm text-muted">Bu turu deneyimlediyseniz diğer gezginlere yardımcı olmak için ilk değerlendirmeyi siz yapın.</p>
          {cta ? <div className="mt-5">{cta}</div> : null}
        </div>
      )}

      {notice ? (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {notice}
        </p>
      ) : null}

      {formOpen ? (
        <form onSubmit={submit} className="mt-5 space-y-5 border border-border bg-white p-5 sm:p-6" style={{ borderRadius: "var(--radius-card)" }}>
          <div>
            <h3 className="text-lg font-semibold text-dark">{own ? "Değerlendirmenizi düzenleyin" : "Deneyiminizi paylaşın"}</h3>
            <p className="mt-1 text-sm text-muted">Yorumunuz, adınızın baş harfleriyle (ör. Ayşe Y.) bu sayfada yayınlanır.</p>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-dark">Puanınız</p>
            <StarInput value={rating} onChange={setRating} disabled={isSaving} />
          </div>

          <div>
            <label htmlFor="review-title" className="mb-1.5 block text-sm font-medium text-dark">
              Başlık <span className="font-normal text-muted">(isteğe bağlı)</span>
            </label>
            <input
              id="review-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={MAX_TITLE}
              disabled={isSaving}
              placeholder="Örn. Harika bir deneyimdi"
              className="h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm text-dark outline-none focus:border-[var(--agency-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--agency-primary)_25%,transparent)]"
            />
          </div>

          <div>
            <label htmlFor="review-comment" className="mb-1.5 block text-sm font-medium text-dark">
              Yorumunuz <span className="font-normal text-muted">(isteğe bağlı)</span>
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={MAX_COMMENT}
              rows={5}
              disabled={isSaving}
              placeholder="Rehber, program, konaklama ve organizasyon hakkında neler düşünüyorsunuz?"
              className="w-full resize-y rounded-lg border border-border bg-white px-3.5 py-3 text-sm leading-6 text-dark outline-none focus:border-[var(--agency-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--agency-primary)_25%,transparent)]"
            />
            <p className="mt-1 text-right text-xs text-muted">
              {comment.length} / {MAX_COMMENT}
            </p>
          </div>

          {error ? <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold text-white shadow-sm transition-opacity disabled:opacity-60"
              style={{ backgroundColor: "var(--agency-primary)" }}
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSaving ? "Gönderiliyor..." : own ? "Güncelle" : "Gönder"}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={isSaving} className="h-11 rounded-full px-5 text-sm font-medium text-muted hover:text-dark">
              Vazgeç
            </button>
          </div>
        </form>
      ) : null}

      {data.items.length > 0 ? (
        <div className="mt-6 space-y-4">
          {data.items.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
          {data.items.length < data.total ? (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-white px-6 text-sm font-semibold text-dark transition-colors hover:bg-surface disabled:opacity-60"
              >
                {isLoadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Daha fazla göster ({data.total - data.items.length})
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
