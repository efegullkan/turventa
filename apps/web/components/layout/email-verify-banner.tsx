"use client";

import { useState } from "react";
import { MailWarning } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { useAuthContext } from "@/lib/auth-context";

/** Reminds the main manager to confirm their e-mail address (the link was
 * mailed at sign-up) and lets them ask for another one. Disappears once
 * verified. Not a gate: nothing is blocked while it shows. */
export function EmailVerifyBanner() {
  const { token, user, isOwner } = useAuthContext();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (!user || !isOwner || user.emailVerified) return null;

  async function resend() {
    if (!token) return;
    setState("sending");
    setError(null);
    try {
      await apiClient.post("/auth/resend-verification", {}, token);
      setState("sent");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gönderilemedi, lütfen tekrar deneyin.");
      setState("idle");
    }
  }

  return (
    <div data-print-hide className="mb-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <MailWarning className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-dark">E-posta adresinizi doğrulayın</p>
        <p className="text-xs text-muted">
          {state === "sent"
            ? `${user.email} adresine yeni bir doğrulama bağlantısı gönderdik.`
            : `${user.email} adresine gönderdiğimiz bağlantıya tıklayın. Şifrenizi unutursanız hesabınıza bu adresle ulaşırsınız.`}
        </p>
        {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
      </div>
      {state !== "sent" ? (
        <button
          type="button"
          onClick={resend}
          disabled={state === "sending"}
          className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-50 disabled:opacity-60"
        >
          {state === "sending" ? "Gönderiliyor..." : "Tekrar gönder"}
        </button>
      ) : null}
    </div>
  );
}
