import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Mail, ReceiptText, Sparkles } from "lucide-react";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { SupportForm } from "@/components/marketing/support-form";

export const metadata: Metadata = {
  title: "Destek",
  description: "Turventa ekibine ulaşın: sorularınız, teknik sorunlarınız ve plan işlemleriniz için bize yazın.",
};

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "";

const quickHelp = [
  { icon: KeyRound, title: "Şifremi unuttum", text: "Giriş yapamıyorsanız e-postanıza şifre sıfırlama bağlantısı gönderebiliriz.", href: "/forgot-password", cta: "Şifreyi sıfırla" },
  { icon: ReceiptText, title: "Plan ve ödeme", text: "Planınızı, kalan sürenizi ve kullanımınızı panelinizdeki Plan & Ödeme sayfasından görebilirsiniz.", href: "/dashboard/plan", cta: "Plan sayfasına git" },
  { icon: Sparkles, title: "Paketleri karşılaştır", text: "Hangi plan size uygun? Tur, kullanıcı ve özellik farklarına bakın.", href: "/pricing", cta: "Fiyatlandırma" },
];

export default function SupportPage() {
  return (
    <>
      <MarketingHeader />
      <main className="bg-surface py-16 sm:py-20">
        <div className="container max-w-5xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand">Destek</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-dark sm:text-4xl">Size nasıl yardımcı olabiliriz?</h1>
            <p className="mt-3 text-base text-muted">
              Sorunuzu yazın, ekibimiz en kısa sürede dönüş yapsın. Aşağıdaki yardımlar sık sorulanlara hızlı çözüm sunar.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <section className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-lg font-semibold text-dark">Bize yazın</h2>
              <p className="mb-5 mt-1 text-sm text-muted">Tüm alanları doldurmanız yeterli; yanıtı e-posta adresinize göndeririz.</p>
              <SupportForm />
              {SUPPORT_EMAIL ? (
                <p className="mt-6 flex items-center gap-2 border-t border-border pt-5 text-sm text-muted">
                  <Mail className="h-4 w-4" />
                  Doğrudan yazmak isterseniz:{" "}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-brand hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                </p>
              ) : null}
            </section>

            <aside className="space-y-4">
              {quickHelp.map(({ icon: Icon, title, text, href, cta }) => (
                <div key={title} className="rounded-2xl border border-border bg-white p-5 shadow-subtle">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-dark">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                  <Link href={href} className="mt-3 inline-block text-sm font-medium text-brand hover:underline">
                    {cta} →
                  </Link>
                </div>
              ))}
            </aside>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
