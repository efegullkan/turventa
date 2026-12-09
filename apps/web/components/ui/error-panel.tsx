"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface ErrorPanelProps {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  message?: string;
  /** Where the secondary button leads. */
  homeHref?: string;
  homeLabel?: string;
  /** Fill the whole viewport (a page-level boundary) or just sit in the content area. */
  fullPage?: boolean;
}

/** What every error boundary shows: a plain-language apology, a retry, and a way
 * out. The technical detail goes to the console (and shows a short reference
 * code, so a visitor can quote it to support) — never onto the screen. */
export function ErrorPanel({
  error,
  reset,
  title = "Bir şeyler ters gitti",
  message = "Bu sayfa şu anda yüklenemedi. Sorun geçici olabilir; tekrar denemenizi öneririz.",
  homeHref = "/",
  homeLabel = "Anasayfaya dön",
  fullPage = false,
}: ErrorPanelProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center px-4 text-center", fullPage ? "min-h-[70vh]" : "min-h-[50vh] py-12")}>
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-dark sm:text-3xl">{title}</h1>
      <p className="mt-3 max-w-md text-sm text-muted sm:text-base">{message}</p>
      {error.digest ? <p className="mt-3 text-xs text-muted/70">Hata kodu: {error.digest}</p> : null}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90"
        >
          <RotateCcw className="h-4 w-4" />
          Tekrar dene
        </button>
        <Link
          href={homeHref}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-white px-5 py-2.5 text-sm font-medium text-dark transition-colors hover:bg-surface"
        >
          <Home className="h-4 w-4" />
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
