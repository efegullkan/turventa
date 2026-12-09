"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/marketing/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, ApiClientError } from "@/lib/api-client";

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Şifreler aynı değil.");
      return;
    }
    setIsSubmitting(true);
    try {
      await apiClient.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Şifre güncellenemedi. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-muted">Bu bağlantı eksik veya hatalı. Lütfen e-postanızdaki bağlantıyı yeniden açın ya da yeni bir tane isteyin.</p>
        <Link href="/forgot-password" className="inline-block text-sm font-medium text-brand hover:underline">
          Yeni bağlantı iste
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <p className="text-sm font-medium text-dark">Şifreniz güncellendi</p>
        <p className="text-sm text-muted">Güvenliğiniz için tüm cihazlardaki oturumlar kapatıldı. Yeni şifrenizle giriş yapabilirsiniz.</p>
        <Link href="/login" className="block pt-1">
          <Button className="w-full">Giriş yap</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-dark">
          Yeni şifre
        </label>
        <Input id="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <p className="mt-1 text-xs text-muted">En az 8 karakter.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-dark">
          Yeni şifre (tekrar)
        </label>
        <Input id="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
      </div>
      {error ? (
        <p className="text-sm text-rose-600">
          {error}{" "}
          {error.includes("geçersiz") ? (
            <Link href="/forgot-password" className="font-medium underline">
              Yeni bağlantı iste
            </Link>
          ) : null}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Kaydediliyor..." : "Şifreyi güncelle"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout title="Yeni şifre belirle" subtitle="Hesabınız için yeni bir şifre seçin.">
      <Suspense fallback={<p className="text-sm text-muted">Yükleniyor...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
