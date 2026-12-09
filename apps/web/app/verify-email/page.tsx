"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { AuthLayout } from "@/components/marketing/auth-layout";
import { Button } from "@/components/ui/button";
import { apiClient, ApiClientError } from "@/lib/api-client";

type State = { kind: "working" } | { kind: "ok" } | { kind: "failed"; message: string };

function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<State>(token ? { kind: "working" } : { kind: "failed", message: "Doğrulama bağlantısı eksik veya hatalı." });
  const started = useRef(false);

  // The link is single-use, so make exactly one request even when React
  // re-runs the effect in development.
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    apiClient
      .post("/auth/verify-email", { token })
      .then(() => setState({ kind: "ok" }))
      .catch((err) => setState({ kind: "failed", message: err instanceof ApiClientError ? err.message : "Doğrulanamadı. Lütfen tekrar deneyin." }));
  }, [token]);

  if (state.kind === "working") {
    return (
      <p className="flex items-center justify-center gap-2 py-4 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Doğrulanıyor...
      </p>
    );
  }

  const ok = state.kind === "ok";
  return (
    <div className="space-y-4 text-center">
      <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${ok ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
        {ok ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
      </span>
      <p className="text-sm font-medium text-dark">{ok ? "E-posta adresiniz doğrulandı" : "Doğrulanamadı"}</p>
      <p className="text-sm text-muted">{ok ? "Teşekkürler, hesabınız artık doğrulanmış." : state.message}</p>
      <Link href={ok ? "/dashboard" : "/login"} className="block pt-1">
        <Button className="w-full">{ok ? "Panele git" : "Giriş yap"}</Button>
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthLayout title="E-posta doğrulama" subtitle="Adresinizin size ait olduğunu doğruluyoruz.">
      <Suspense fallback={<p className="text-sm text-muted">Yükleniyor...</p>}>
        <VerifyEmail />
      </Suspense>
    </AuthLayout>
  );
}
