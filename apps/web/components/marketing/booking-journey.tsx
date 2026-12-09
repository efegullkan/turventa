"use client";

import { useState } from "react";
import { Bell, CalendarDays, CheckCircle2, Globe, Send, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCycle, useIsVisible } from "./use-motion";

const STEPS = [
  { icon: Globe, title: "Müşteri sitenizi açar", detail: "Markanızla hazırlanmış vitrinde turları gezer" },
  { icon: CalendarDays, title: "Tur ve tarih seçer", detail: "Kalkış, kişi sayısı ve toplam tutar anında hesaplanır" },
  { icon: Send, title: "Talebini gönderir", detail: "Kontenjan otomatik kilitlenir, fazla satış olmaz" },
  { icon: Bell, title: "Panelinize düşer", detail: "Bildirim ve rezervasyon referansı oluşur" },
  { icon: CheckCircle2, title: "Siz onaylarsınız", detail: "Onaylayın, reddedin ya da ödeme kaydı ekleyin" },
  { icon: UserCheck, title: "Müşteri takip eder", detail: "Kendi hesabından rezervasyon durumunu görür" },
];

/** Replaces a generic feature ribbon with the one thing every visitor wants
 * to know: what actually happens when a customer books. A glowing packet
 * travels the whole flow; each stage lights up as it passes. */
export function BookingJourney() {
  const { ref, visible } = useIsVisible<HTMLDivElement>(0.3);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useCycle(STEPS.length, 2200, visible && !paused);
  const progress = (active / (STEPS.length - 1)) * 100;

  return (
    <section
      aria-label="Bir rezervasyonun yolculuğu"
      className="relative overflow-hidden bg-navy py-16 text-white sm:py-20"
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(70%_80%_at_50%_50%,black,transparent)]"
      />
      <div aria-hidden className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
      <div aria-hidden className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-brand-soft/20 blur-3xl" />

      <div className="container relative">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand-soft">Bir rezervasyonun yolculuğu</span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
            Müşteri tıklar, siz panelden yönetirsiniz
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
            WhatsApp mesajı, telefon notu ya da Excel satırı yok — ilk tıklamadan onaya kadar her adım sistemde.
          </p>
        </div>

        <div
          ref={ref}
          className="relative mt-12"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* horizontal track (desktop) */}
          <div aria-hidden className="absolute left-[8.33%] right-[8.33%] top-[27px] hidden h-0.5 rounded-full bg-white/15 lg:block">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-brand to-brand-soft transition-[width] duration-[1400ms] ease-in-out"
              style={{ width: `${progress}%` }}
            >
              <span className="absolute -right-2 -top-[7px] h-4 w-4 rounded-full bg-white shadow-[0_0_20px_6px_rgba(139,155,255,0.8)]" />
            </div>
          </div>

          <ol className="relative grid grid-cols-1 gap-3 lg:grid-cols-6 lg:gap-2">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === active;
              const isDone = index < active;
              return (
                <li key={step.title}>
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "group flex w-full items-start gap-4 rounded-2xl p-3 text-left transition-all duration-500 lg:flex-col lg:items-center lg:gap-0 lg:text-center",
                      isActive ? "bg-white/10 lg:-translate-y-1" : "hover:bg-white/5"
                    )}
                  >
                    <span
                      className={cn(
                        "relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border transition-all duration-500",
                        isActive
                          ? "scale-110 border-white/40 bg-brand text-white shadow-[0_0_32px_6px_rgba(79,107,255,0.55)]"
                          : isDone
                            ? "border-brand/50 bg-brand/25 text-white"
                            : "border-white/15 bg-navy text-white/60"
                      )}
                    >
                      <Icon className="h-6 w-6" />
                      {isActive ? <span className="absolute inset-0 animate-ping rounded-2xl border border-brand-soft/60" /> : null}
                    </span>
                    <span className="min-w-0 lg:mt-4">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-brand-soft">{index + 1}. Adım</span>
                      <span className={cn("mt-0.5 block text-sm font-bold transition-colors", isActive ? "text-white" : "text-white/80")}>
                        {step.title}
                      </span>
                      <span
                        className={cn(
                          "mt-1 block text-xs leading-relaxed text-white/55 transition-all duration-500",
                          isActive ? "max-h-24 opacity-100" : "max-h-24 opacity-70 lg:max-h-0 lg:overflow-hidden lg:opacity-0"
                        )}
                      >
                        {step.detail}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
