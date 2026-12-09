"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import type { TourDisplayDiscountDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { TourGrid } from "./tour-grid";

type PriceBucket = "all" | "low" | "mid" | "high";
type DurationBucket = "all" | "1-3" | "4-7" | "8+";
type SortOption = "default" | "price-asc" | "price-desc" | "duration-asc" | "duration-desc";

const money = (value: number) => `₺${value.toLocaleString("tr-TR")}`;

/** Price brackets that fit the agency's own prices: the familiar ₺3.000 / ₺6.000 split for
 * domestic day tours, tertiles (rounded to a clean step) when the tours cost much more. */
function priceThresholds(tours: TourDTO[]): [number, number] {
  const prices = tours.map((tour) => tour.pricePerPerson).sort((a, b) => a - b);
  if (prices.length < 3 || prices[Math.floor(prices.length / 2)] <= 9000) return [3000, 6000];
  const step = prices[prices.length - 1] > 60000 ? 10000 : 5000;
  const round = (value: number) => Math.max(step, Math.round(value / step) * step);
  const low = round(prices[Math.floor(prices.length / 3)]);
  const high = Math.max(low + step, round(prices[Math.floor((prices.length * 2) / 3)]));
  return [low, high];
}

function priceBuckets([low, high]: [number, number]): { value: PriceBucket; label: string }[] {
  return [
    { value: "all", label: "Tüm Fiyatlar" },
    { value: "low", label: `${money(low)} altı` },
    { value: "mid", label: `${money(low)} – ${money(high)}` },
    { value: "high", label: `${money(high)} üzeri` },
  ];
}

const DURATION_BUCKETS: { value: DurationBucket; label: string }[] = [
  { value: "all", label: "Tüm Süreler" },
  { value: "1-3", label: "1–3 gün" },
  { value: "4-7", label: "4–7 gün" },
  { value: "8+", label: "8+ gün" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Önerilen Sıralama" },
  { value: "price-asc", label: "Fiyat: Düşükten Yükseğe" },
  { value: "price-desc", label: "Fiyat: Yüksekten Düşüğe" },
  { value: "duration-asc", label: "Süre: Kısadan Uzuna" },
  { value: "duration-desc", label: "Süre: Uzundan Kısaya" },
];

function matchesPriceBucket(price: number, bucket: PriceBucket, [low, high]: [number, number]): boolean {
  if (bucket === "all") return true;
  if (bucket === "low") return price < low;
  if (bucket === "mid") return price >= low && price <= high;
  return price > high;
}

function matchesDurationBucket(days: number, bucket: DurationBucket): boolean {
  if (bucket === "all") return true;
  if (bucket === "1-3") return days <= 3;
  if (bucket === "4-7") return days >= 4 && days <= 7;
  return days >= 8;
}

export function ToursSearchGrid({
  agencySlug,
  tours,
  theme,
  discounts,
}: {
  agencySlug: string;
  tours: TourDTO[];
  theme?: WebsiteTheme;
  discounts?: Record<string, TourDisplayDiscountDTO>;
}) {
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [priceBucket, setPriceBucket] = useState<PriceBucket>("all");
  const [durationBucket, setDurationBucket] = useState<DurationBucket>("all");
  const [sort, setSort] = useState<SortOption>("default");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Arrived from a "Kategoriye Göre Keşfedin" link on the homepage — pre-select that category.
  // Arrived from the hero/destination search — pre-fill the free-text query.
  useEffect(() => {
    const initialCategory = searchParams.get("kategori");
    if (initialCategory) {
      setSelectedCategories(new Set([initialCategory]));
    }
    const initialQuery = searchParams.get("q");
    if (initialQuery) {
      setQuery(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const thresholds = useMemo(() => priceThresholds(tours), [tours]);
  const PRICE_BUCKETS = useMemo(() => priceBuckets(thresholds), [thresholds]);
  const categories = useMemo(() => Array.from(new Set(tours.map((tour) => tour.category))), [tours]);

  function toggleCategory(category: string) {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  function clearFilters() {
    setQuery("");
    setSelectedCategories(new Set());
    setPriceBucket("all");
    setDurationBucket("all");
    setSort("default");
  }

  const hasActiveFilters =
    query.trim().length > 0 || selectedCategories.size > 0 || priceBucket !== "all" || durationBucket !== "all";

  const filtered = tours
    .filter((tour) => {
      const normalizedQuery = query.trim().toLowerCase();
      const matchesQuery =
        !normalizedQuery ||
        tour.name.toLowerCase().includes(normalizedQuery) ||
        tour.location.toLowerCase().includes(normalizedQuery);
      const matchesCategory = selectedCategories.size === 0 || selectedCategories.has(tour.category);
      return (
        matchesQuery &&
        matchesCategory &&
        matchesPriceBucket(tour.pricePerPerson, priceBucket, thresholds) &&
        matchesDurationBucket(tour.durationDays, durationBucket)
      );
    })
    .sort((a, b) => {
      if (sort === "price-asc") return a.pricePerPerson - b.pricePerPerson;
      if (sort === "price-desc") return b.pricePerPerson - a.pricePerPerson;
      if (sort === "duration-asc") return a.durationDays - b.durationDays;
      if (sort === "duration-desc") return b.durationDays - a.durationDays;
      return 0;
    });

  const filtersPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-dark">Filtrele</p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-muted hover:text-dark"
          >
            Temizle
          </button>
        ) : null}
      </div>

      <div>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">Fiyat Aralığı</p>
        <div className="space-y-2">
          {PRICE_BUCKETS.map((bucket) => (
            <label key={bucket.value} className="flex cursor-pointer items-center gap-2 text-sm text-dark">
              <input
                type="radio"
                name="priceBucket"
                checked={priceBucket === bucket.value}
                onChange={() => setPriceBucket(bucket.value)}
                className="h-4 w-4 border-border"
                style={{ accentColor: "var(--agency-primary)" }}
              />
              {bucket.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted">Süre</p>
        <div className="space-y-2">
          {DURATION_BUCKETS.map((bucket) => (
            <label key={bucket.value} className="flex cursor-pointer items-center gap-2 text-sm text-dark">
              <input
                type="radio"
                name="durationBucket"
                checked={durationBucket === bucket.value}
                onChange={() => setDurationBucket(bucket.value)}
                className="h-4 w-4 border-border"
                style={{ accentColor: "var(--agency-primary)" }}
              />
              {bucket.label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div data-sharp className="grid grid-cols-1 gap-10 lg:grid-cols-4">
      <aside className="hidden lg:col-span-1 lg:block">
        <div className="sticky top-28 rounded-xl border border-border bg-white p-5">{filtersPanel}</div>
      </aside>

      <div className="lg:col-span-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tur veya lokasyon ara..."
              className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-dark placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--agency-primary)]/30"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMobileFilters(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-white px-4 text-sm font-medium text-dark lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filtrele
            {hasActiveFilters ? (
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "var(--agency-primary)" }}
              />
            ) : null}
          </button>

          <Select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
            className="h-10 sm:w-64"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {categories.length > 1 ? (
          <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategories(new Set())}
              aria-pressed={selectedCategories.size === 0}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300",
                selectedCategories.size === 0 ? "border-transparent text-white shadow-card" : "border-border bg-white text-muted hover:text-dark"
              )}
              style={selectedCategories.size === 0 ? { backgroundColor: "var(--agency-primary)" } : undefined}
            >
              Tümü
              <span className="ml-1.5 text-xs opacity-80">{tours.length}</span>
            </button>
            {categories.map((category) => {
              const isActive = selectedCategories.has(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleCategory(category)}
                  aria-pressed={isActive}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-300",
                    isActive ? "border-transparent text-white shadow-card" : "border-border bg-white text-muted hover:text-dark"
                  )}
                  style={isActive ? { backgroundColor: "var(--agency-primary)" } : undefined}
                >
                  {category}
                  <span className="ml-1.5 text-xs opacity-80">{tours.filter((tour) => tour.category === category).length}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {hasActiveFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {query.trim() ? (
              <FilterChip label={`"${query.trim()}"`} onRemove={() => setQuery("")} />
            ) : null}
            {Array.from(selectedCategories).map((category) => (
              <FilterChip key={category} label={category} onRemove={() => toggleCategory(category)} />
            ))}
            {priceBucket !== "all" ? (
              <FilterChip
                label={PRICE_BUCKETS.find((b) => b.value === priceBucket)!.label}
                onRemove={() => setPriceBucket("all")}
              />
            ) : null}
            {durationBucket !== "all" ? (
              <FilterChip
                label={DURATION_BUCKETS.find((b) => b.value === durationBucket)!.label}
                onRemove={() => setDurationBucket("all")}
              />
            ) : null}
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-muted underline-offset-2 hover:text-dark hover:underline"
            >
              Tümünü temizle
            </button>
          </div>
        ) : null}

        <p className="mt-4 text-sm text-muted">
          <span className="font-medium text-dark">{filtered.length}</span> tur bulundu
        </p>

        <div className="mt-6">
          <TourGrid agencySlug={agencySlug} tours={filtered} theme={theme} discounts={discounts} />
        </div>
      </div>

      {showMobileFilters ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-dark/40"
            onClick={() => setShowMobileFilters(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-semibold text-dark">Filtrele</p>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                aria-label="Kapat"
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-dark"
                )}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {filtersPanel}
            <button
              type="button"
              onClick={() => setShowMobileFilters(false)}
              className="mt-6 w-full rounded-md py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--agency-primary)" }}
            >
              Sonuçları Göster ({filtered.length})
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white py-1 pl-3 pr-2 text-xs font-medium text-dark transition-colors hover:border-[var(--agency-primary)]/40"
    >
      {label}
      <X className="h-3 w-3 text-muted" />
    </button>
  );
}
