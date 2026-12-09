"use client";

import { useState } from "react";
import { BadgePercent, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClientError } from "@/lib/api-client";

interface OfferCodeBoxProps {
  /** Set once a code is accepted: shown instead of the input. */
  applied: { title: string; detail?: string } | null;
  /** Checks / takes the code; throw (or reject) to show the message under the box. */
  onApply: (code: string) => Promise<void>;
  onRemove?: () => void;
  /** Start with the input showing (e.g. the visitor arrived with a code in the link). */
  defaultOpen?: boolean;
  initialCode?: string;
  className?: string;
}

/** "Teklif kodunuz var mı?" — shared by the sign-up form and the plan page. */
export function OfferCodeBox({ applied, onApply, onRemove, defaultOpen = false, initialCode = "", className }: OfferCodeBoxProps) {
  const [open, setOpen] = useState(defaultOpen || initialCode !== "");
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onApply(code.trim());
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Kod doğrulanamadı.");
    } finally {
      setBusy(false);
    }
  }

  if (applied) {
    return (
      <div className={className}>
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
            <Check className="h-3 w-3" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-900">{applied.title}</p>
            {applied.detail ? <p className="mt-0.5 text-xs text-emerald-800/80">{applied.detail}</p> : null}
          </div>
          {onRemove ? (
            <button
              type="button"
              onClick={() => {
                setCode("");
                setError(null);
                onRemove();
              }}
              aria-label="Teklifi kaldır"
              className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className={className}>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
          <BadgePercent className="h-4 w-4" />
          Teklif kodunuz var mı?
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <label htmlFor="offer-code" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-dark">
        <BadgePercent className="h-4 w-4 text-brand" />
        Teklif kodu
      </label>
      <div className="flex gap-2">
        <Input
          id="offer-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void apply();
            }
          }}
          placeholder="ÖRN. ANADOLU25"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          className="font-mono uppercase tracking-wide"
        />
        <Button type="button" variant="outline" onClick={() => void apply()} disabled={busy || !code.trim()}>
          {busy ? "Kontrol..." : "Uygula"}
        </Button>
      </div>
      {error ? <p className="mt-1.5 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
