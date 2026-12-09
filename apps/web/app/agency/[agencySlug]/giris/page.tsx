"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/public/auth-shell";
import { useCustomerAuth, ApiClientError } from "@/lib/customer-auth-context";
import { isDemoSlug } from "@/lib/demo/constants";

export default function CustomerLoginPage() {
  const router = useRouter();
  const params = useParams<{ agencySlug: string }>();
  const searchParams = useSearchParams();
  const { login } = useCustomerAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDemoSlug(params.agencySlug)) {
      setError("Bu bir demo sitesidir; hesap girişi devre dışı. Gerçek bir acente sitesinde müşterileriniz buradan giriş yapar.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      const redirect = searchParams.get("redirect");
      router.push(redirect || `/agency/${params.agencySlug}/hesabim`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Giriş yapılamadı. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      icon={<LogIn className="h-6 w-6" />}
      title="Tekrar hoş geldiniz"
      subtitle="Rezervasyonlarınızı ve favorilerinizi görmek için hesabınıza giriş yapın."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-dark">
              E-posta
            </label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={isSubmitting}
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-dark">
              Şifre
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={isSubmitting}
            />
          </div>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <Button
            type="submit"
            className="w-full text-white hover:brightness-90"
            style={{ backgroundColor: "var(--agency-primary)" }}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Giriş yapılıyor..." : "Giriş Yap"}
          </Button>

          <p className="text-center text-sm text-muted">
            Hesabınız yok mu?{" "}
            <Link
              href={`/agency/${params.agencySlug}/kayit${
                searchParams.get("redirect") ? `?redirect=${encodeURIComponent(searchParams.get("redirect")!)}` : ""
              }`}
              className="font-medium hover:underline"
              style={{ color: "var(--agency-primary)" }}
            >
              Hemen oluşturun
            </Link>
          </p>
        </form>
    </AuthShell>
  );
}
