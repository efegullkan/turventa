"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn, formatCurrency } from "@/lib/utils";
import { useAnimatedNumber, useInView, useReducedMotion } from "@/components/marketing/use-motion";

export { Reveal } from "@/components/marketing/reveal";

/** Counts a stat up from zero the first time it scrolls into view. Only
 * plain whole numbers animate ("1200+", "%98", "10 Yıl"); anything else —
 * "7/24", "1.5K" — is shown exactly as the agency typed it. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const match = value.match(/^(\D*?)(\d{1,9})(\D*)$/);
  const { ref, inView } = useInView<HTMLSpanElement>(0.4);
  const target = match ? Number(match[2]) : 0;
  const animated = useAnimatedNumber(target, 1400, inView && Boolean(match));

  if (!match) return <span className={className}>{value}</span>;

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {match[1]}
      {Math.round(animated).toLocaleString("tr-TR", { useGrouping: false })}
      {match[3]}
    </span>
  );
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Live countdown to a campaign's end. Renders nothing until mounted (so the
 * server and client never disagree on "now") and nothing once it has ended. */
export function Countdown({
  endAt,
  className,
  variant = "blocks",
}: {
  endAt: string;
  className?: string;
  variant?: "blocks" | "inline";
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) return null;
  const remaining = new Date(endAt).getTime() - now;
  if (remaining <= 0) return null;

  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  if (variant === "inline") {
    return (
      <span className={cn("items-center gap-1 text-xs tabular-nums opacity-90", className)} role="timer">
        <span aria-hidden>·</span>
        {days > 0 ? `${days}g ` : ""}
        {pad(hours)}:{pad(minutes)}:{pad(seconds)}
      </span>
    );
  }

  const cells: [string, string][] = [
    [pad(days), "Gün"],
    [pad(hours), "Saat"],
    [pad(minutes), "Dk"],
    [pad(seconds), "Sn"],
  ];

  return (
    <div className={cn("flex items-center gap-2", className)} role="timer" aria-label="Kampanyanın bitmesine kalan süre">
      {cells.map(([value, label], index) => (
        <div key={label} className="flex items-center gap-2">
          <div className="min-w-[46px] rounded-lg bg-white/15 px-2 py-1.5 text-center backdrop-blur-sm">
            <p className="text-lg font-extrabold leading-none tabular-nums text-white">{value}</p>
            <p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-white/70">{label}</p>
          </div>
          {index < cells.length - 1 ? <span className="text-white/50">:</span> : null}
        </div>
      ))}
    </div>
  );
}

export interface HeroSlide {
  image: string;
  label?: string;
  href?: string;
}

/** Full-bleed hero imagery: crossfades through the agency's own tour photos
 * with a slow "Ken Burns" push-in, and optionally names the tour on screen so
 * the hero doubles as a showcase. A single image just gets the push-in. */
export function HeroBackdrop({
  slides,
  showCaption = false,
  showDots = false,
  intervalMs = 6500,
}: {
  slides: HeroSlide[];
  showCaption?: boolean;
  showDots?: boolean;
  intervalMs?: number;
}) {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || slides.length < 2) return;
    const timer = setInterval(() => setActive((current) => (current + 1) % slides.length), intervalMs);
    return () => clearInterval(timer);
  }, [reduced, slides.length, intervalMs]);

  if (slides.length === 0) return null;
  const current = slides[active];

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        {slides.map((slide, index) => (
          <div
            key={slide.image}
            className={cn(
              "absolute inset-0 transition-opacity duration-[1400ms] ease-in-out",
              index === active ? "opacity-100" : "opacity-0"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.image}
              alt=""
              className={cn("h-full w-full object-cover", index === active && !reduced && "anim-kenburns")}
              loading={index === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>

      {showCaption && current.label ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-24 z-[2] hidden sm:block">
          <div className="container flex justify-end">
            <Link
              key={current.image}
              href={current.href ?? "#"}
              className="anim-slide-up pointer-events-auto group flex items-center gap-3 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/70">Şu an vitrinde</span>
                <span className="block max-w-[220px] truncate text-sm font-bold">{current.label}</span>
              </span>
              <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      ) : null}

      {showDots && slides.length > 1 ? (
        <div className="absolute inset-x-0 bottom-28 z-[2] hidden justify-center gap-2 sm:flex">
          {slides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              aria-label={`${index + 1}. görsele geç`}
              onClick={() => setActive(index)}
              className={cn("h-1.5 rounded-full bg-white transition-all duration-500", index === active ? "w-8 opacity-100" : "w-2 opacity-50")}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** A price that ticks smoothly to its new value when the selection changes. */
export function AnimatedMoney({ value, currency, className }: { value: number; currency: string; className?: string }) {
  const animated = useAnimatedNumber(value, 550, true);
  return <span className={cn("tabular-nums", className)}>{formatCurrency(Math.round(animated), currency)}</span>;
}
