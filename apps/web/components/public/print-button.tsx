"use client";

import { Printer } from "lucide-react";

/** Triggers the browser's print dialog — visitors can "Save as PDF" from
 * there to keep a copy of their booking reference without any new backend. */
export function PrintButton() {
  return (
    <button
      type="button"
      data-print-hide
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-[var(--agency-primary)]/40 hover:text-dark"
    >
      <Printer className="h-3.5 w-3.5" />
      Yazdır / PDF Kaydet
    </button>
  );
}
