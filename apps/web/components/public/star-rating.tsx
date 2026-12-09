"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** One amber for every star on every agency theme — a rating reads the same everywhere. */
const STAR_COLOR = "#F5A524";
const STAR_EMPTY = "#D0D5DD";

function Row({ size, filled }: { size: number; filled: boolean }) {
  return (
    <span className="flex shrink-0">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} width={size} height={size} strokeWidth={1.5} style={{ color: filled ? STAR_COLOR : STAR_EMPTY }} fill="currentColor" className="shrink-0" />
      ))}
    </span>
  );
}

/** Read-only stars; a value like 4.6 fills the fifth star 60 %. */
export function StarRating({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
  const percent = Math.max(0, Math.min(5, value)) * 20;
  return (
    <span className={cn("relative inline-flex", className)} role="img" aria-label={`5 üzerinden ${value.toLocaleString("tr-TR")}`}>
      <Row size={size} filled={false} />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${percent}%` }}>
        <Row size={size} filled />
      </span>
    </span>
  );
}

/** Compact "★ 4.8 (23)" for cards and hero rows; renders nothing without reviews. */
export function RatingChip({
  average,
  count,
  tone = "light",
  className,
}: {
  average?: number | null;
  count?: number;
  /** "dark" is for use on photos and dark backgrounds. */
  tone?: "light" | "dark";
  className?: string;
}) {
  if (!count || average == null) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-semibold", tone === "dark" ? "text-white" : "text-dark", className)}>
      <Star width={14} height={14} fill="currentColor" strokeWidth={0} style={{ color: STAR_COLOR }} />
      {average.toLocaleString("tr-TR", { minimumFractionDigits: 1 })}
      <span className={cn("font-normal", tone === "dark" ? "text-white/70" : "text-muted")}>({count})</span>
    </span>
  );
}

const LABELS = ["", "Çok kötü", "Kötü", "Orta", "İyi", "Mükemmel"];

/** Clickable stars for the review form: hover previews, click (or arrow keys) chooses. */
export function StarInput({ value, onChange, disabled = false }: { value: number; onChange: (value: number) => void; disabled?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Puanınız"
        className="flex"
        onMouseLeave={() => setHover(0)}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "ArrowRight" || event.key === "ArrowUp") onChange(Math.min(5, (value || 0) + 1));
          if (event.key === "ArrowLeft" || event.key === "ArrowDown") onChange(Math.max(1, (value || 2) - 1));
        }}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} yıldız`}
            tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 disabled:opacity-50"
          >
            <Star width={32} height={32} strokeWidth={1.5} fill="currentColor" style={{ color: n <= shown ? STAR_COLOR : STAR_EMPTY }} />
          </button>
        ))}
      </div>
      <span className="min-w-[5.5rem] text-sm font-medium text-muted" aria-live="polite">
        {shown ? LABELS[shown] : "Puan verin"}
      </span>
    </div>
  );
}
