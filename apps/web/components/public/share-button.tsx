"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface ShareButtonProps {
  title: string;
  text: string;
}

/** Native share sheet on supporting devices (mostly mobile), falling back to
 * copying the current page URL to the clipboard everywhere else. */
export function ShareButton({ title, text }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  // Starts false on both server and client to avoid a hydration mismatch,
  // then flips after mount once `navigator` is actually available.
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  async function handleShare() {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // user cancelled the native share sheet — not an error
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard access denied — nothing more we can do silently
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-[var(--agency-primary)]/40 hover:text-dark"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Bağlantı kopyalandı
        </>
      ) : (
        <>
          {canNativeShare ? <Share2 className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
          Paylaş
        </>
      )}
    </button>
  );
}
