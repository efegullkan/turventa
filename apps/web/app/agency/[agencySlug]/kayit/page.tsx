"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/public/auth-shell";
import { useCustomerAuth, ApiClientError } from "@/lib/customer-auth-context";
import { isDemoSlug } from "@/lib/demo/constants";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const params = useParams<{ agencySlug: string }>();
  const searchParams = useSearchParams();
  const { register } = useCustomerAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDemoSlug(params.agencySlug)) {
      setError("Bu bir demo sitesidir; hesap oluşturma devre dışı. Gerçek bir acente sitesinde müşterileriniz buradan kayıt olur.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await register({ firstName, lastName, email, password, phone: phone || undefined });
      const redirect = searchParams.get("redirect");
      router.push(redirect || `/agency/${params.agencySlug}/hesabim`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Hesap oluşturulamadı. Lütfen tekrar deneyin.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell
      icon={<UserPlus className="h-6 w-6" />}
      title="Hesap oluşturun"
      subtitle="Rezervasyon taleplerinizi ve favori turlarınızı tek yerden takip edin."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-dark">
                Ad
              </label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-dark">
                Soyad
              </label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>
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
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-dark">
              Telefon <span className="font-normal text-muted">(opsiyonel)</span>
            </label>
            <Input
              id="phone"
              type="tel"
              placeholder="0532 000 00 00"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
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
              minLength={8}
              disabled={isSubmitting}
            />
            <p className="mt-1 text-xs text-muted">En az 8 karakter.</p>
          </div>

          <p className="text-xs leading-relaxed text-muted">
            Hesap oluşturarak{" "}
            <Link href={`/agency/${params.agencySlug}/gizlilik`} target="_blank" className="font-medium underline underline-offset-2">
              Gizlilik ve KVKK Aydınlatma Metni
            </Link>
            &apos;ni okuduğunuzu onaylarsınız. Verileriniz yalnızca rezervasyon ve hesap işlemleriniz için kullanılır.
          </p>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <Button
            type="submit"
            className="w-full text-white hover:brightness-90"
            style={{ backgroundColor: "var(--agency-primary)" }}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Hesap oluşturuluyor..." : "Hesap Oluştur"}
          </Button>

          <p className="text-center text-sm text-muted">
            Zaten hesabınız var mı?{" "}
            <Link
              href={`/agency/${params.agencySlug}/giris${
                searchParams.get("redirect") ? `?redirect=${encodeURIComponent(searchParams.get("redirect")!)}` : ""
              }`}
              className="font-medium hover:underline"
              style={{ color: "var(--agency-primary)" }}
            >
              Giriş yapın
            </Link>
          </p>
        </form>
    </AuthShell>
  );
}
