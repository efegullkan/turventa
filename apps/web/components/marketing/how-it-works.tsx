"use client";

import Link from "next/link";
import { ArrowRight, Bell, Check, Globe, ImageIcon, Loader2, Rocket, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import { useMarketingPlans } from "./plans-context";
import { SectionHeading } from "./section-heading";
import { useAnimatedNumber, useInView, useStages, useTypewriter } from "./use-motion";

const STEPS = [
  {
    icon: UserPlus,
    title: "Kayıt olun",
    text: "Acente adınızı girin, planınızı seçin. Kayıt olduğunuz anda markanıza özel web siteniz ve yönetim paneliniz hazır olur.",
    chips: ["Kredi kartı yok", "Dakikalar içinde"],
    stage: "from-[#EEF1FF] via-[#E2E8FF] to-[#CBD5FF]",
  },
  {
    icon: Rocket,
    title: "Turlarınızı ekleyin",
    text: "Tur bilgilerini, fiyatı ve kalkış tarihlerini girin. Taslak olarak hazırlayın, hazır olunca tek tıkla yayınlayın.",
    chips: ["Gün/gece, fiyat, kontenjan", "Tek tıkla yayın"],
    stage: "from-[#E8FBF3] via-[#D7F5E8] to-[#BDEBD6]",
  },
  {
    icon: Globe,
    title: "Satışa başlayın",
    text: "Site adresinizi paylaşın. Gelen rezervasyon talepleri panelinize düşer; siz onaylar, müşterinizi bilgilendirirsiniz.",
    chips: ["Anında bildirim", "Kontenjan otomatik"],
    stage: "from-[#FFF4E6] via-[#FFE8CC] to-[#FFD9AE]",
  },
];

export function HowItWorks() {
  return (
    <section id="nasil-calisir" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Nasıl çalışır"
          title="Üç adımda satışa hazırsınız"
          subtitle="Kurulum, yazılım bilgisi veya ajans gerektirmez. İlk turunuzu aynı gün yayınlayabilirsiniz."
        />

        <div className="relative mt-16 grid grid-cols-1 gap-8 lg:grid-cols-3 lg:gap-6">
          {/* dashed connector between the cards (desktop) */}
          <svg
            aria-hidden
            className="pointer-events-none absolute left-0 top-[118px] hidden h-6 w-full lg:block"
            viewBox="0 0 1000 24"
            preserveAspectRatio="none"
          >
            <path d="M333 12 H 367" stroke="#4F6BFF" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" opacity="0.5" />
            <path d="M666 12 H 700" stroke="#4F6BFF" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" opacity="0.5" />
          </svg>

          {STEPS.map((step, index) => (
            <StepCard key={step.title} step={step} index={index} />
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center gap-3">
          <Link href="/register" className="group">
            <Button size="lg" className="marketing-shine h-12 px-8 text-base">
              Hemen kayıt olun
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Link>
          <p className="text-xs text-muted">Kredi kartı gerekmez · İstediğiniz zaman bırakabilirsiniz</p>
        </div>
      </div>
    </section>
  );
}

function StepCard({ step, index }: { step: (typeof STEPS)[number]; index: number }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const Icon = step.icon;

  return (
    <div
      ref={ref}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-card transition-all duration-700 hover:-translate-y-1.5 hover:shadow-lifted-lg",
        inView ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
      )}
      style={{ transitionDelay: `${index * 160}ms` }}
    >
      <div className={cn("relative h-[300px] overflow-hidden bg-gradient-to-br p-5", step.stage)}>
        <div
          aria-hidden
          className="absolute inset-0 opacity-70 [background-image:radial-gradient(rgba(23,37,84,0.10)_1px,transparent_1px)] [background-size:18px_18px]"
        />
        <span className="absolute left-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-base font-extrabold text-white shadow-lifted">
          {index + 1}
        </span>
        <div className="relative flex h-full items-center justify-center pt-4">
          {inView ? (
            index === 0 ? (
              <SignupStage />
            ) : index === 1 ? (
              <TourStage />
            ) : (
              <LaunchStage />
            )
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <h3 className="text-xl font-extrabold tracking-tight text-dark">{step.title}</h3>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{step.text}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {step.chips.map((chip) => (
            <span key={chip} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-dark">
              <Check className="h-3 w-3 text-emerald-500" />
              {chip}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── step 1: sign-up, plan pick, account provisioning ─────────────── */
function SignupStage() {
  const { packages: plans, featured } = useMarketingPlans();
  const featuredIndex = Math.max(0, plans.findIndex((pkg) => pkg.id === featured?.id));
  const name = useTypewriter("Güneş Turizm", true, 65);
  const typed = name === "Güneş Turizm";
  const stage = useStages([1300, 2100, 2700, 3300, 3900]);

  return (
    <div className="w-full max-w-[290px] rounded-2xl border border-white/80 bg-white p-4 shadow-[0_24px_50px_-18px_rgba(23,37,84,0.45)]">
      <p className="text-xs font-extrabold text-dark">Hesabınızı oluşturun</p>
      <div className="mt-2.5 flex h-8 items-center rounded-lg border border-brand/40 bg-white px-2.5 text-xs font-semibold text-dark ring-2 ring-brand/10">
        {name}
        <span className={cn("ml-0.5 h-3.5 w-px bg-brand", !typed && "anim-caret")} />
      </div>

      <div className="mt-2.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(plans.length, 1)}, minmax(0, 1fr))` }}>
        {plans.map((pkg, planIndex) => {
          const plan = pkg.name;
          const price = pkg.monthlyPrice <= 0 ? "Ücretsiz" : formatCurrency(pkg.monthlyPrice, pkg.currency);
          const selected = stage >= 1 ? planIndex === featuredIndex : planIndex === 0;
          return (
            <div
              key={pkg.id}
              className={cn(
                "rounded-lg border px-1.5 py-1.5 text-center transition-all duration-500",
                selected ? "scale-[1.04] border-brand bg-brand/10 shadow-subtle" : "border-border bg-white"
              )}
            >
              <p className={cn("truncate text-[9px] font-bold", selected ? "text-brand" : "text-muted")}>{plan}</p>
              <p className="text-[10px] font-extrabold text-dark">{price}</p>
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          "mt-3 flex h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold text-white transition-colors duration-500",
          stage >= 5 ? "bg-emerald-500" : "bg-brand"
        )}
      >
        {stage >= 5 ? (
          <>
            <Check className="h-3.5 w-3.5" /> Hesabınız hazır
          </>
        ) : stage >= 2 ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Hazırlanıyor…
          </>
        ) : (
          "Hesabı oluştur"
        )}
      </div>

      <ul className="mt-2.5 space-y-1">
        {["Web siteniz oluşturuldu", "Yönetim paneli hazır", "Tur kategorileri eklendi"].map((item, itemIndex) =>
          stage >= itemIndex + 3 ? (
            <li key={item} className="anim-row-in flex items-center gap-1.5 text-[10px] font-semibold text-dark">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-2.5 w-2.5" />
              </span>
              {item}
            </li>
          ) : null
        )}
      </ul>
    </div>
  );
}

/* ── step 2: create a tour and publish ────────────────────────────── */
function TourStage() {
  const stage = useStages([700, 1300, 1900, 2700, 3400]);

  return (
    <div className="relative w-full max-w-[290px]">
      <div className="rounded-2xl border border-white/80 bg-white p-3.5 shadow-[0_24px_50px_-18px_rgba(6,78,59,0.4)]">
        <div className="flex gap-2.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-rose-400 to-brand text-white">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-dark">Kapadokya Balon Turu</p>
            <p className="text-[10px] text-muted">2 Gün 1 Gece · ₺4.200 / kişi</p>
            <span className="mt-1 inline-block rounded-full bg-surface px-2 py-0.5 text-[9px] font-semibold text-muted">Kültür & Tarih</span>
          </div>
        </div>

        <p className="mt-3 text-[9px] font-bold uppercase tracking-wide text-muted">Kalkış tarihleri</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {["12 Kasım", "26 Kasım", "10 Aralık"].map((date, dateIndex) =>
            stage > dateIndex ? (
              <span key={date} className="anim-pop-in rounded-full border border-brand/30 bg-brand/5 px-2.5 py-1 text-[10px] font-bold text-brand">
                {date}
              </span>
            ) : null
          )}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-surface px-2.5 py-2">
          <span className="text-[10px] font-bold text-dark">{stage >= 4 ? "Yayında" : "Taslak"}</span>
          <span className={cn("relative h-4 w-8 rounded-full transition-colors duration-500", stage >= 4 ? "bg-emerald-500" : "bg-border")}>
            <span
              className={cn(
                "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all duration-500",
                stage >= 4 ? "left-[18px]" : "left-0.5"
              )}
            />
          </span>
        </div>
      </div>

      {stage >= 5 ? (
        <div className="anim-toast-in absolute -bottom-3 -right-2 flex items-center gap-2 rounded-xl border border-border bg-white px-2.5 py-2 shadow-lifted-lg">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Globe className="h-3.5 w-3.5" />
          </span>
          <span>
            <span className="block text-[10px] font-extrabold text-dark">Sitenizde yayında</span>
            <span className="block text-[9px] text-muted">Müşteriler artık görebilir</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ── step 3: first request arrives ────────────────────────────────── */
function LaunchStage() {
  const stage = useStages([900, 1700, 2500]);
  const count = useAnimatedNumber(stage >= 3 ? 1 : 0, 500, true);

  return (
    <div className="relative flex w-full max-w-[300px] items-center justify-center gap-3">
      {/* customer's phone */}
      <div className="w-[116px] shrink-0 rounded-[22px] border-[5px] border-dark bg-white p-1 shadow-[0_24px_50px_-14px_rgba(16,24,40,0.55)]">
        <div className="overflow-hidden rounded-[16px]">
          <div className="bg-gradient-to-br from-navy to-brand px-2 pb-2.5 pt-2.5">
            <p className="text-[6px] font-medium uppercase tracking-wider text-white/70">Güneş Turizm</p>
            <p className="mt-0.5 text-[9px] font-extrabold leading-tight text-white">Kapadokya Balon Turu</p>
          </div>
          <div className="space-y-1 bg-white p-1.5">
            <div className="h-7 rounded bg-gradient-to-br from-amber-300 via-rose-400 to-brand" />
            <p className="text-[8px] font-bold text-dark">₺4.200 / kişi</p>
            <div className="relative">
              <div
                className={cn(
                  "rounded-md py-1 text-center text-[8px] font-bold text-white transition-all duration-300",
                  stage >= 1 ? "scale-95 bg-emerald-500" : "bg-brand"
                )}
              >
                {stage >= 1 ? "Talep gönderildi ✓" : "Rezervasyon Yap"}
              </div>
              {stage === 1 ? <span className="absolute inset-0 animate-ping rounded-md border-2 border-brand/60" /> : null}
            </div>
          </div>
        </div>
      </div>

      {/* owner's panel */}
      <div className="w-[150px] shrink-0 space-y-2">
        <div className="rounded-xl border border-white/80 bg-white p-2.5 shadow-lifted">
          <p className="text-[8px] font-bold uppercase tracking-wide text-muted">Yeni talepler</p>
          <p className="mt-0.5 text-2xl font-extrabold tabular-nums text-brand">{Math.round(count)}</p>
        </div>
        {stage >= 2 ? (
          <div className="anim-toast-in flex items-center gap-2 rounded-xl border border-border bg-white px-2.5 py-2 shadow-lifted-lg">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[9px] font-extrabold text-dark">Yeni rezervasyon talebi</span>
              <span className="block truncate text-[8px] text-muted">Ayşe K. · 2 kişi</span>
            </span>
          </div>
        ) : (
          <div className="h-[46px]" />
        )}
        {stage >= 3 ? (
          <div className="anim-pop-in flex items-center justify-center gap-1 rounded-lg bg-emerald-50 py-1.5 text-[9px] font-bold text-emerald-700">
            <Sparkles className="h-3 w-3" /> Kontenjan kilitlendi
          </div>
        ) : null}
      </div>
    </div>
  );
}

