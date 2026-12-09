"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Globe, Info, Loader2, Search, X } from "lucide-react";
import type { DomainSearchDTO, DomainSearchResultDTO } from "@turventa/shared";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LockedFeature } from "@/components/billing/upgrade-nudges";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";
import { useBilling } from "@/lib/billing-context";
import { cn } from "@/lib/utils";

function ResultCard({ result }: { result: DomainSearchResultDTO }) {
  const available = result.status === "available";
  const taken = result.status === "taken";

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border bg-white p-5 shadow-card transition-shadow",
        available ? "border-emerald-200 ring-1 ring-emerald-100" : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
            available ? "bg-emerald-50 text-emerald-700" : taken ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
          )}
        >
          {available ? <Check className="h-3 w-3" /> : taken ? <X className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
          {available ? "Müsait" : taken ? "Alınmış" : "Sorgulanamadı"}
        </span>
        <span className="text-xs font-semibold uppercase text-muted">.{result.tld}</span>
      </div>

      <p className="mt-4 break-words text-lg font-extrabold leading-snug tracking-tight text-dark">
        {result.domain.slice(0, -(result.tld.length + 1))}
        <span className="whitespace-nowrap">.{result.tld}</span>
      </p>

      <div className="mt-auto pt-5">
        {available ? (
          <p className="text-sm font-medium text-emerald-700">Bu alan adı alınabilir görünüyor.</p>
        ) : taken ? (
          <p className="text-sm text-muted">Bu alan adı başkası tarafından kayıtlı.</p>
        ) : (
          <p className="text-sm text-muted">Sonuç alınamadı, lütfen tekrar deneyin.</p>
        )}
      </div>
    </div>
  );
}

export default function DomainPage() {
  const { token } = useAuthContext();
  const { billing } = useBilling();
  const locked = billing?.currentPackage?.customDomainEnabled === false;

  const [input, setInput] = useState("");
  const [data, setData] = useState<DomainSearchDTO | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const search = useCallback(
    async (name: string) => {
      if (!token) return;
      const id = ++requestId.current;
      setIsSearching(true);
      setError(null);
      try {
        const query = name.trim() ? `?name=${encodeURIComponent(name.trim())}` : "";
        const result = await apiClient.get<DomainSearchDTO>(`/domains/search${query}`, token);
        if (requestId.current !== id) return;
        setData(result);
        setInput(result.name);
      } catch (err) {
        if (requestId.current !== id) return;
        setError(err instanceof ApiClientError ? err.message : "Sorgu yapılamadı, lütfen tekrar deneyin.");
      } finally {
        if (requestId.current === id) setIsSearching(false);
      }
    },
    [token]
  );

  // Opening the page already answers for the agency's own name.
  useEffect(() => {
    if (billing && !locked) void search("");
  }, [billing, locked, search]);

  const availableCount = data?.results.filter((result) => result.status === "available").length ?? 0;
  return (
    <div className="space-y-6">
      <PageHeader title="Özel Alan Adı" subtitle="Sitenizi acenta1.com gibi kendi alan adınızda yayınlamak için uygun adı bulun." />

      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="text-sm">
          <p className="font-semibold text-dark">Alan adı ücreti plan fiyatına dahil değildir</p>
          <p className="mt-0.5 text-muted">
            Özel alan adı planınızdaki bir özelliktir; alan adının kendisi ise kayıt şirketinde yıllık olarak ayrıca ücretlendirilir
            ve aylık plan ücretinize eklenmez.
          </p>
        </div>
      </div>

      {locked ? (
        <LockedFeature
          title="Özel alan adı mevcut planınızda yok"
          description="Sitenizi kendi alan adınızda yayınlamak için bu özelliği içeren bir plana geçin. Alan adı ücreti plan fiyatından ayrıdır."
        />
      ) : (
        <>
          <Card>
            <CardContent className="p-5">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void search(input);
                }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Örn. acenta1"
                    className="pl-9"
                    aria-label="Alan adı"
                    maxLength={80}
                    autoComplete="off"
                  />
                </div>
                <Button type="submit" disabled={isSearching || input.trim().length < 2} className="sm:w-40">
                  {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  Sorgula
                </Button>
              </form>
              <p className="mt-2 text-xs text-muted">
                .com, .org ve .net uzantıları aynı anda sorgulanır. Türkçe karakterler ve boşluklar otomatik düzeltilir.
              </p>
            </CardContent>
          </Card>

          {error ? <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

          {data ? (
            <section aria-live="polite" className={cn("space-y-3 transition-opacity", isSearching && "opacity-60")}>
              <p className="text-sm text-muted">
                {data.usedAgencyName ? (
                  <>
                    Acentenizin adına göre <strong className="text-dark">{data.name}</strong> sorgulandı.{" "}
                  </>
                ) : null}
                {availableCount > 0 ? `${availableCount} uzantı müsait.` : "Bu ad üç uzantıda da müsait değil; başka bir ad deneyin."}
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {data.results.map((result) => (
                  <ResultCard key={result.domain} result={result} />
                ))}
              </div>
              <p className="text-xs text-muted">
                Müsaitlik bilgisi alan adı kayıt merkezlerinden anlık alınmıştır. Alan adı satın alma ve sitenize bağlama adımları üzerinde çalışıyoruz; şimdilik bu sayfadan hangi adın
                müsait olduğunu görebilirsiniz.
              </p>
            </section>
          ) : !error ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Alan adları sorgulanıyor...
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
