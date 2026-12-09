"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DASHBOARD_DEMO_PATH, DEMO_SITE_PATH } from "@/lib/marketing-config";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";
import { useCycle, useIsVisible } from "./use-motion";

const THEMES = [
  { id: "modern", name: "Modern Travel", text: "Ferah, temiz ve güven veren — çoğu acente için ideal." },
  { id: "premium", name: "Premium Travel", text: "Editoryal, zarif ve sakin — butik ve lüks turlar için." },
  { id: "adventure", name: "Adventure Discovery", text: "Enerjik ve renkli — doğa, macera ve genç kitle için." },
] as const;

const TOURS = [
  { name: "Kapadokya Balon Turu", price: "₺4.200", from: "from-amber-300 via-rose-400 to-indigo-500" },
  { name: "Efes Antik Kent", price: "₺1.850", from: "from-sky-300 to-blue-600" },
  { name: "Pamukkale", price: "₺2.100", from: "from-cyan-200 to-emerald-500" },
];

function SiteFooter({ dark = false }: { dark?: boolean }) {
  return (
    <div className={cn("mt-auto flex items-center justify-between px-4 py-2 text-[8px]", dark ? "bg-[#1b1f33] text-white/70" : "bg-navy text-white/75")}>
      <span className="font-bold text-white">Güneş Turizm</span>
      <span>0850 000 00 00 · info@gunesturizm.com</span>
    </div>
  );
}

function ModernSite() {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-bold text-navy">Güneş Turizm</span>
        <span className="flex gap-3 text-[9px] font-medium text-muted">
          <span>Turlar</span>
          <span>Blog</span>
          <span>İletişim</span>
        </span>
        <span className="rounded-full border border-border px-2.5 py-1 text-[9px] font-semibold text-dark">Giriş Yap</span>
      </div>
      <div className="bg-gradient-to-br from-navy via-[#2b3f9a] to-[#4F6BFF] px-5 pb-7 pt-6">
        <p className="max-w-[210px] text-xl font-extrabold leading-tight text-white">Hayalindeki yolculuk burada başlıyor</p>
        <div className="mt-3 flex max-w-[270px] items-center gap-2 rounded-full bg-white p-1 pl-3 shadow-lifted">
          <Search className="h-3 w-3 text-[#4F6BFF]" />
          <span className="flex-1 text-[9px] text-muted">Nereye gitmek istersiniz?</span>
          <span className="rounded-full bg-[#4F6BFF] px-2.5 py-1 text-[9px] font-semibold text-white">Keşfet</span>
        </div>
      </div>
      <div className="grid grid-cols-3 content-start gap-2.5 bg-surface p-3.5">
        {TOURS.map((tour) => (
          <div key={tour.name} className="overflow-hidden rounded-xl border border-border bg-white shadow-card">
            <div className={cn("h-20 bg-gradient-to-br", tour.from)} />
            <div className="p-2">
              <p className="truncate text-[10px] font-bold text-dark">{tour.name}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#4F6BFF]">{tour.price}</span>
                <span className="rounded-full bg-[#4F6BFF] px-2 py-0.5 text-[8px] font-semibold text-white">İncele</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <SiteFooter />
    </div>
  );
}

function PremiumSite() {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="relative bg-gradient-to-b from-[#1b1f33] via-[#2a2f4a] to-[#3b3a52] px-5 pb-9 pt-3">
        <div className="flex items-center justify-between text-[8px] font-medium uppercase tracking-[0.2em] text-white/80">
          <span className="font-bold tracking-[0.18em] text-white">Güneş Turizm</span>
          <span className="flex gap-4">
            <span>Turlar</span>
            <span>Blog</span>
            <span>İletişim</span>
          </span>
        </div>
        <div className="mt-7 text-center">
          <p className="text-[8px] font-semibold uppercase tracking-[0.3em] text-white/60">Güneş Turizm</p>
          <p className="font-display mx-auto mt-2 max-w-[250px] text-[22px] font-semibold italic leading-tight text-white">
            Hayalindeki yolculuk burada başlıyor
          </p>
          <span className="mt-3 inline-block border border-white/60 px-4 py-1.5 text-[8px] font-medium uppercase tracking-[0.2em] text-white">
            Turları Keşfet
          </span>
        </div>
      </div>
      <div className="grid grid-cols-3 content-start gap-2.5 bg-white p-3.5">
        {TOURS.map((tour) => (
          <div key={tour.name} className="relative aspect-[4/4.2] overflow-hidden">
            <div className={cn("absolute inset-0 bg-gradient-to-br", tour.from)} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute left-1.5 top-1.5 border border-white/60 px-1.5 py-0.5 text-[6px] font-medium uppercase tracking-widest text-white">
              Kültür
            </span>
            <div className="absolute inset-x-0 bottom-0 p-2">
              <p className="font-display text-[10px] font-semibold italic leading-tight text-white">{tour.name}</p>
              <p className="mt-1 border-t border-white/30 pt-1 text-[8px] text-white/90">{tour.price}</p>
            </div>
          </div>
        ))}
      </div>
      <SiteFooter dark />
    </div>
  );
}

function AdventureSite() {
  return (
    <div className="flex h-full flex-col bg-[#F1FAF4]">
      <div className="px-3 pt-3">
        <div className="flex items-center justify-between rounded-full bg-white px-3.5 py-2 shadow-lifted">
          <span className="text-[10px] font-extrabold text-[#15803D]">Güneş Turizm</span>
          <span className="flex gap-2 text-[8px] font-bold text-dark">
            <span className="rounded-full bg-[#16A34A] px-2 py-0.5 text-white">Turlar</span>
            <span className="px-1 py-0.5">Blog</span>
            <span className="px-1 py-0.5">İletişim</span>
          </span>
          <span className="rounded-full bg-[#F97316] px-2.5 py-1 text-[8px] font-bold text-white">Giriş</span>
        </div>
      </div>
      <div className="px-5 pb-6 pt-5">
        <p className="max-w-[230px] text-[22px] font-black uppercase leading-[1.05] tracking-tight text-[#14532D]">
          Bir sonraki maceran seni bekliyor
        </p>
        <span className="mt-3 inline-block rounded-full bg-[#F97316] px-4 py-1.5 text-[9px] font-extrabold text-white shadow-lifted">
          Keşfetmeye Başla
        </span>
      </div>
      <div className="grid grid-cols-3 content-start gap-2.5 px-3.5 pb-3.5">
        {TOURS.map((tour) => (
          <div key={tour.name} className="overflow-hidden rounded-2xl border-2 border-[#BBF7D0] bg-white">
            <div className={cn("relative h-[72px] bg-gradient-to-br", tour.from)}>
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#16A34A] px-1.5 py-0.5 text-[7px] font-bold uppercase text-white">Doğa</span>
            </div>
            <div className="p-2">
              <p className="truncate text-[10px] font-extrabold text-dark">{tour.name}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#15803D]">{tour.price}</span>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] text-[8px] text-white">↗</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <SiteFooter />
    </div>
  );
}

const SITES = [ModernSite, PremiumSite, AdventureSite];
const POINTS = [
  "Logonuz ve renkleriniz otomatik uygulanır",
  "Tur galerisi, program ve kalkış tarihleri hazır",
  "Telefon, tablet ve bilgisayarda kusursuz görünür",
  "Teknik kurulum veya ajans ücreti yok",
];

export function WebsiteShowcase() {
  const { ref, visible } = useIsVisible<HTMLDivElement>(0.3);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useCycle(THEMES.length, 4500, visible && !paused);

  return (
    <section id="web-sitesi" className="scroll-mt-20 bg-white py-20 sm:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Web siteniz"
          title="Müşterileriniz sizin markanızı görür, bizi değil"
          subtitle="Kayıt olduğunuz an acentenize özel bir satış sitesi yayına girer. Tasarım yönünü seçin, gerisini Turventa halleder."
        />

        <div
          ref={ref}
          className="mt-14 grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* browser */}
          <div className="relative order-2 lg:order-1">
            <div aria-hidden className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/15 via-transparent to-navy/10 blur-2xl" />
            <div className="overflow-hidden rounded-2xl border border-dark/10 bg-white shadow-[0_40px_80px_-28px_rgba(23,37,84,0.5)]">
              <div className="flex items-center gap-3 border-b border-border bg-surface px-3.5 py-2.5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                </div>
                <div className="mx-auto flex h-6 w-full max-w-[300px] items-center justify-center rounded-md bg-white text-[10px] text-muted shadow-subtle">
                  turventa.com/agency/gunes-turizm
                </div>
              </div>
              <div className="relative aspect-[16/11.5] sm:aspect-[16/10]">
                {SITES.map((Site, siteIndex) => (
                  <div
                    key={THEMES[siteIndex].id}
                    aria-hidden={siteIndex !== index}
                    className={cn(
                      "absolute inset-0 transition-all duration-700 ease-out",
                      siteIndex === index ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-2 scale-[0.985] opacity-0"
                    )}
                  >
                    <Site />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* copy + theme picker */}
          <div className="order-1 lg:order-2">
            <p className="text-sm font-bold text-dark">Tasarım yönünü seçin — anında değişir</p>
            <div className="mt-3 space-y-2.5">
              {THEMES.map((theme, themeIndex) => {
                const isActive = themeIndex === index;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setIndex(themeIndex)}
                    aria-pressed={isActive}
                    className={cn(
                      "w-full rounded-xl border p-3.5 text-left transition-all duration-300",
                      isActive ? "border-brand bg-brand/5 shadow-card" : "border-border bg-white hover:border-brand/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-dark">{theme.name}</span>
                      <span
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                          isActive ? "border-brand bg-brand text-white" : "border-border text-transparent"
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{theme.text}</p>
                  </button>
                );
              })}
            </div>

            <ul className="mt-6 space-y-2.5">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-dark">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/register" className="group">
                <Button size="lg" className="marketing-shine h-11 px-6">
                  Sitenizi oluşturun
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link
                href={DEMO_SITE_PATH}
                target="_blank"
                className="inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-navy"
              >
                Canlı örneği gezin
                <ExternalLink className="h-4 w-4" />
              </Link>
              <Link
                href={DASHBOARD_DEMO_PATH}
                target="_blank"
                className="inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-navy"
              >
                Yönetim panelini deneyin
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
