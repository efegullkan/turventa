"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/marketing/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiClient, ApiClientError } from "@/lib/api-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiClient.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "İstek gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Şifremi unuttum"
      subtitle="E-posta adresinizi yazın, size yeni şifre belirleme bağlantısı gönderelim."
      footer={
        <Link href="/login" className="font-medium text-brand hover:underline">
          Girişe dön
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <MailCheck className="h-6 w-6" />
          </span>
          <p className="text-sm font-medium text-dark">İsteğiniz alındı</p>
          <p className="text-sm text-muted">
            <strong className="text-dark">{email}</strong> adresiyle kayıtlı bir hesap varsa, şifre sıfırlama bağlantısı birkaç dakika
            içinde gelen kutunuza ulaşır. Bağlantı 1 saat geçerlidir. E-postayı göremezseniz gereksiz (spam) klasörünüze de bakın.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-dark">
              E-posta
            </label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ornek@acenta.com"
            />
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Gönderiliyor..." : "Bağlantı gönder"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
