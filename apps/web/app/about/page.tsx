import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { CtaBand } from "@/components/marketing/cta-band";
import { Reveal } from "@/components/marketing/reveal";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "Turventa, profesyonel seyahat acenteleri için geliştirilen dijital satış platformudur.",
};

const principles = [
  {
    title: "Acenteler için inşa edildi",
    description: "Her özellik, gerçek acente operasyonlarının (tur, rezervasyon, müşteri, kampanya) ihtiyaçlarından yola çıkarak tasarlanıyor.",
  },
  {
    title: "Sade ve güvenilir",
    description: "Dağınık arayüzler yerine, modern SaaS ürünlerinde alışık olduğunuz sadelik ve güveni sunuyoruz.",
  },
  {
    title: "Katman katman gelişim",
    description: "Önce sağlam bir temel kuruyoruz; yeni yetenekleri gerçek kullanım ihtiyaçlarına göre adım adım ekliyoruz.",
  },
];

export default function AboutPage() {
  return (
    <>
      <MarketingHeader />
      <main>
        <section className="relative overflow-hidden border-b border-border bg-surface py-16 sm:py-20">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-navy/10 blur-3xl"
          />
          <div className="container relative max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-dark sm:text-4xl">
              Acenteler için inşa edildi
            </h1>
            <p className="mt-4 text-base text-muted sm:text-lg">
              Turventa, profesyonel seyahat acentelerinin dijital satış kanallarını modern ve
              güvenilir bir altyapı üzerinde yönetebilmesi için geliştiriliyor.
            </p>
          </div>
        </section>

        <section className="bg-white py-16 sm:py-20">
          <div className="container max-w-2xl space-y-6 text-base leading-relaxed text-muted">
            <p>
              Geleneksel acente yazılımları genellikle eski, dağınık ve yönetmesi zor arayüzlerle
              geliyor. Turventa bunun yerine, modern SaaS ürünlerinde alışık olduğunuz sadelik ve
              güveni acenteniz için sunuyor.
            </p>
            <p>
              Ürünümüzü, acentelerin gerçek operasyonel ihtiyaçlarını temel alarak adım adım
              geliştiriyoruz: önce sağlam bir temel, ardından katman katman yeni yetenekler.
            </p>
          </div>

          <div className="container mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {principles.map((item, index) => (
              <Reveal key={item.title} delay={index * 120}>
                <div className="h-full rounded-xl border border-border bg-white p-6 shadow-subtle transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
                  <h3 className="text-sm font-semibold text-dark">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <CtaBand />
      </main>
      <MarketingFooter />
    </>
  );
}
