"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Compass, MapPin, Search, Tag } from "lucide-react";
import type { TourDTO, WebsiteTheme } from "@turventa/shared";
import { cn } from "@/lib/utils";

interface DestinationSearchBarProps {
  agencySlug: string;
  tours: TourDTO[];
  theme?: WebsiteTheme;
}

interface DestinationOption {
  location: string;
  count: number;
}

/** Floating, boarding-pass-style search card that overlaps the hero image —
 * the classic "where do you want to go?" opener travel sites lead with.
 * Submits into the existing /turlar search+filter grid via the `q` param,
 * reusing its filtering logic rather than duplicating it. */
export function DestinationSearchBar({ agencySlug, tours, theme }: DestinationSearchBarProps) {
  const router = useRouter();
  const direction = theme?.designDirection ?? "modern_travel";
  const isPremium = direction === "premium_travel";
  const isAdventure = direction === "adventure_discovery";
  const [destination, setDestination] = useState("");
  const [category, setCategory] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const rootRef = useRef<HTMLFormElement>(null);

  const destinations = useMemo<DestinationOption[]>(() => {
    const counts = new Map<string, number>();
    for (const tour of tours) {
      counts.set(tour.location, (counts.get(tour.location) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => a.location.localeCompare(b.location, "tr"));
  }, [tours]);

  const categories = useMemo(() => Array.from(new Set(tours.map((tour) => tour.category))).sort((a, b) => a.localeCompare(b, "tr")), [tours]);
  const showCategory = !isPremium && !isAdventure && categories.length > 1;

  const filtered = useMemo(() => {
    const normalized = destination.trim().toLowerCase();
    if (!normalized) return destinations;
    return destinations.filter((option) => option.location.toLowerCase().includes(normalized));
  }, [destinations, destination]);

  useEffect(() => {
    setHighlighted(0);
  }, [destination, isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function go(value: string, categoryValue: string = category) {
    const params = new URLSearchParams();
    if (value) params.set("q", value);
    if (showCategory && categoryValue) params.set("kategori", categoryValue);
    const qs = params.toString();
    router.push(`/agency/${agencySlug}/turlar${qs ? `?${qs}` : ""}`);
  }

  function selectDestination(location: string) {
    setDestination(location);
    setIsOpen(false);
    go(location);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsOpen(false);
    go(destination);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setHighlighted((index) => Math.min(index + 1, filtered.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter" && isOpen && filtered[highlighted]) {
      event.preventDefault();
      selectDestination(filtered[highlighted].location);
    }
  }

  return (
    <form
      ref={rootRef}
      onSubmit={handleSubmit}
      className={cn(
        "relative z-10 mx-auto flex w-full flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center sm:gap-2",
        showCategory ? "max-w-5xl" : "max-w-3xl",
        isPremium
          ? "border border-dark/15 shadow-sm sm:rounded-none"
          : isAdventure
            ? "rounded-2xl border-2 shadow-lifted sm:rounded-full sm:p-2.5"
            : "rounded-3xl border border-border shadow-lifted-lg sm:rounded-full sm:p-3"
      )}
      style={isAdventure ? { borderColor: "color-mix(in srgb, var(--agency-primary) 25%, white)" } : undefined}
    >
      <div className="relative flex flex-1 items-center gap-3 rounded-full px-3 py-2 sm:pl-6">
        <MapPin className="h-5 w-5 shrink-0" style={{ color: "var(--agency-primary)" }} />
        <div className="flex-1">
          <label htmlFor="destination-search" className="block text-xs font-semibold text-dark">
            Nereye gitmek istersiniz?
          </label>
          <input
            id="destination-search"
            autoComplete="off"
            value={destination}
            onChange={(event) => {
              setDestination(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Gezi noktası veya tur adı ara"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls="destination-options"
            aria-autocomplete="list"
            className="w-full bg-transparent text-base text-dark placeholder:text-muted/70 focus:outline-none"
          />
        </div>

        {destinations.length > 0 ? (
          <button
            type="button"
            onClick={() => setIsOpen((value) => !value)}
            aria-label={isOpen ? "Gezi noktası listesini kapat" : "Gezi noktası listesini aç"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-dark"
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", isOpen && "rotate-180")} />
          </button>
        ) : null}

        {isOpen && filtered.length > 0 ? (
          <div
            id="destination-options"
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+12px)] z-20 max-h-80 overflow-y-auto rounded-2xl border border-border bg-white p-2 shadow-lifted"
          >
            <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Popüler Gezi Noktaları
            </p>
            {filtered.map((option, index) => (
              <button
                key={option.location}
                type="button"
                role="option"
                aria-selected={index === highlighted}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => selectDestination(option.location)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                  index === highlighted ? "bg-surface" : "hover:bg-surface"
                )}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--agency-primary) 12%, white)",
                    color: "var(--agency-primary)",
                  }}
                >
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-dark">{option.location}</span>
                  <span className="block text-xs text-muted">
                    {option.count} {option.count === 1 ? "tur" : "tur"}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {showCategory ? (
        <div className="relative flex flex-1 items-center gap-3 rounded-none border-t border-border px-3 py-2 sm:rounded-full sm:border-l sm:border-t-0 sm:pl-6">
          <Tag className="h-5 w-5 shrink-0" style={{ color: "var(--agency-primary)" }} />
          <div className="flex-1">
            <label htmlFor="category-search" className="block text-xs font-semibold text-dark">
              Tur türü
            </label>
            <select
              id="category-search"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-base text-dark focus:outline-none"
            >
              <option value="">Tüm turlar</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-muted" />
        </div>
      ) : null}

      <button
        type="submit"
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-2 px-8 py-4 text-base font-semibold text-white transition-transform hover:scale-[1.02] active:scale-[0.99]",
          isPremium ? "uppercase tracking-wider" : "rounded-full",
          isAdventure && "font-bold"
        )}
        style={{ backgroundColor: "var(--agency-primary)" }}
      >
        <Search className="h-4 w-4" />
        Keşfet
      </button>

      {destinations.length > 0 && !showCategory ? (
        <div className="hidden items-center gap-1.5 pr-2 text-xs text-muted md:flex">
          <Compass className="h-3.5 w-3.5" />
          <span className="whitespace-nowrap">{destinations.length} gezi noktası</span>
        </div>
      ) : null}
    </form>
  );
}
