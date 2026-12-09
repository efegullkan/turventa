"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Grid2x2, X } from "lucide-react";
import type { TourDTO } from "@turventa/shared";
import { cn } from "@/lib/utils";

/** Layout classes for the desktop mosaic's side tiles, by how many there are
 * (the lead photo always takes the left 2×2 block of the 4×2 grid). */
const SIDE_TILE_CLASSES: Record<number, string[]> = {
  1: ["col-span-2 row-span-2"],
  2: ["col-span-2", "col-span-2"],
  3: ["col-span-2", "", ""],
  4: ["", "", "", ""],
};

/** Photo gallery for a tour: a desktop mosaic (one lead photo plus up to four
 * more, with a "show all" tile) and a swipe-style single image with a
 * thumbnail strip on mobile. Every photo opens the fullscreen lightbox with
 * keyboard navigation. The cover photo is already the page hero, so only the
 * tour's additional gallery photos are shown here. */
export function TourGallery({ tour }: { tour: TourDTO }) {
  const images = Array.from(new Set((tour.galleryImages ?? []).filter(Boolean)));
  const [active, setActive] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    if (!isLightboxOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsLightboxOpen(false);
      if (event.key === "ArrowLeft") goTo(active - 1);
      if (event.key === "ArrowRight") goTo(active + 1);
    }
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLightboxOpen, active]);

  if (images.length === 0) return null;

  function goTo(index: number) {
    setActive((index + images.length) % images.length);
  }

  function openAt(index: number) {
    setActive(index);
    setIsLightboxOpen(true);
  }

  const sideImages = images.slice(1, 5);
  const sideClasses = SIDE_TILE_CLASSES[sideImages.length] ?? [];
  const hiddenCount = images.length - 5;
  const radius = { borderRadius: "var(--radius-card)" };

  return (
    <div data-sharp>
      {/* Desktop / tablet mosaic */}
      <div className="relative hidden h-[420px] grid-cols-4 grid-rows-2 gap-3 overflow-hidden md:grid lg:h-[500px]" style={radius}>
        <button
          type="button"
          onClick={() => openAt(0)}
          aria-label="Fotoğrafı büyüt"
          className={cn("group relative overflow-hidden bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2", sideImages.length === 0 ? "col-span-4 row-span-2" : "col-span-2 row-span-2")}
          style={{ outlineColor: "var(--agency-primary)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[0]}
            alt={`${tour.name} - fotoğraf 1`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>

        {sideImages.map((url, index) => {
          const isLastTile = index === sideImages.length - 1;
          return (
            <button
              key={url}
              type="button"
              onClick={() => openAt(index + 1)}
              aria-label={`${index + 2}. fotoğrafı büyüt`}
              className={cn("group relative overflow-hidden bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2", sideClasses[index])}
              style={{ outlineColor: "var(--agency-primary)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${tour.name} - fotoğraf ${index + 2}`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {isLastTile && hiddenCount > 0 ? (
                <span className="absolute inset-0 flex items-center justify-center bg-dark/55 text-lg font-semibold text-white">
                  +{hiddenCount} fotoğraf
                </span>
              ) : null}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => openAt(0)}
          className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-dark shadow-lifted transition-colors hover:bg-white"
        >
          <Grid2x2 className="h-4 w-4" />
          Tüm fotoğrafları gör ({images.length})
        </button>
      </div>

      {/* Mobile: one large photo with arrows, plus a thumbnail strip */}
      <div className="md:hidden">
        <div className="relative aspect-[4/3] overflow-hidden bg-surface" style={radius}>
          <button
            type="button"
            onClick={() => openAt(active)}
            className="block h-full w-full"
            aria-label="Fotoğrafı büyüt"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[active]} alt={`${tour.name} - fotoğraf ${active + 1}`} className="h-full w-full object-cover" />
          </button>
          <span className="pointer-events-none absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-dark shadow-sm">
            <Expand className="h-4 w-4" />
          </span>
          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => goTo(active - 1)}
                aria-label="Önceki fotoğraf"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-dark shadow-sm"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => goTo(active + 1)}
                aria-label="Sonraki fotoğraf"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-dark shadow-sm"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-3 right-3 rounded-full bg-dark/65 px-3 py-1 text-xs font-medium text-white">
                {active + 1} / {images.length}
              </div>
            </>
          ) : null}
        </div>

        {images.length > 1 ? (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {images.map((url, index) => (
              <button
                key={url}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`${index + 1}. fotoğrafa geç`}
                className={cn(
                  "h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-surface transition",
                  index === active ? "border-[var(--agency-primary)]" : "border-transparent opacity-75"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {isLightboxOpen ? (
        <div role="dialog" aria-modal="true" aria-label="Fotoğraf galerisi" className="fixed inset-0 z-50 flex flex-col bg-dark/95 p-4">
          <div className="flex items-center justify-between text-white">
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
              {active + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label="Kapat"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[active]}
              alt={`${tour.name} - fotoğraf ${active + 1}`}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => goTo(active - 1)}
                  aria-label="Önceki fotoğraf"
                  className="absolute left-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(active + 1)}
                  aria-label="Sonraki fotoğraf"
                  className="absolute right-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="flex justify-center gap-2 overflow-x-auto pb-1">
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`${index + 1}. fotoğrafa geç`}
                  className={cn(
                    "h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition",
                    index === active ? "border-white" : "border-transparent opacity-60 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
