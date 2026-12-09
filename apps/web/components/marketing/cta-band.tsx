import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DotGridPattern } from "@/components/public/decorative";
import { Reveal } from "./reveal";

const trustPoints = ["Kredi kartı gerekmez", "Dakikalar içinde kurulum", "Taahhüt yok"];

export function CtaBand() {
  return (
    <section className="relative overflow-hidden bg-navy py-20 sm:py-24">
      <DotGridPattern id="cta-dots" className="pointer-events-none absolute inset-0 text-white/[0.045]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-[360px] w-[360px] animate-float-slow rounded-full bg-brand/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 bottom-0 h-[280px] w-[280px] rounded-full bg-brand-soft/15 blur-3xl"
      />
      <Reveal className="container relative flex flex-col items-center gap-6 text-center">
        <h2 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          Acentenizin online satış kanalını bugün açın
        </h2>
        <p className="max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
          Kayıt olun, ilk turunuzu yayınlayın, kendi markanızla rezervasyon talebi almaya başlayın.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/register" className="group">
            <Button
              size="lg"
              className="marketing-shine h-12 bg-white px-7 text-dark shadow-[0_16px_40px_-12px_rgba(255,255,255,0.35)] transition-transform hover:scale-[1.03] hover:bg-white/90 active:scale-[0.98]"
            >
              Ücretsiz Başla
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Link>
          <Link href="/pricing">
            <Button size="lg" variant="outline" className="h-12 border-white/25 bg-transparent text-white hover:bg-white/10">
              Planları incele
            </Button>
          </Link>
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-5">
          {trustPoints.map((point) => (
            <span key={point} className="inline-flex items-center gap-1.5 text-xs text-white/55">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-soft" />
              {point}
            </span>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
