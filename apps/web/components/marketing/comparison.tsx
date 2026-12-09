"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarOff,
  Check,
  FileSpreadsheet,
  GripVertical,
  Languages,
  Lock,
  MessageCircle,
  PhoneMissed,
  ShieldCheck,
  StickyNote,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";
import { useInView, useIsVisible, useReducedMotion } from "./use-motion";

const CHANGES = [
  ["Talepler WhatsApp ve telefonda dağınık", "Tüm talepler tek panelde, durumlarıyla"],
  ["Kontenjan Excel'de elle takip ediliyor", "Talep gelince kontenjan otomatik kilitlenir"],
  ["Web sitesi için ajans ve yıllık ücret", "Markalı site kayıt anında hazır"],
  ["Müşteri bilgisi defterde ya da telefonda", "Geçmiş, not ve görevlerle müşteri takibi"],
  ["İndirimler tek tek paylaşılıyor", "Kampanya sitenizde kendiliğinden yayınlanır"],
  ["Ay sonunda elle satış hesabı", "Satış raporları anlık"],
];

const ASSURANCES = [
  { icon: Lock, title: "Veri izolasyonu", text: "Her acentenin verisi diğerlerinden tamamen ayrı" },
  { icon: ShieldCheck, title: "Rol bazlı yetki", text: "Ekibiniz yalnızca izin verdiğiniz bölümleri görür" },
  { icon: Languages, title: "Tamamen Türkçe", text: "Panel ve müşteri sitesi Türkçe" },
  { icon: CalendarOff, title: "Taahhüt yok", text: "İstediğiniz zaman kullanmayı bırakabilirsiniz" },
];

/** The "before" half: deliberately cluttered tools, tilted and overlapping. */
function MessySide() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#EFE9DF]">
      <div
        aria-hidden
        className="absolute inset-0 opacity-50 [background-image:linear-gradient(rgba(120,100,70,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(120,100,70,0.12)_1px,transparent_1px)] [background-size:28px_28px]"
      />
      <span className="absolute left-4 top-4 z-10 rounded-full bg-dark/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
        Bugün — dağınık
      </span>

      {/* WhatsApp */}
      <div className="absolute left-[3%] top-[17%] w-[44%] max-w-[250px] -rotate-3 rounded-2xl bg-white p-3 shadow-lifted">
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp · 47 okunmamış
        </p>
        <div className="mt-2 space-y-1.5">
          <p className="w-[85%] rounded-lg rounded-tl-none bg-[#DCF8C6] px-2 py-1 text-[10px] text-dark">Balon turuna 4 kişi yer var mı?</p>
          <p className="ml-auto w-[70%] rounded-lg rounded-tr-none bg-surface px-2 py-1 text-[10px] text-dark">Hangi tarih için?</p>
          <p className="w-[60%] rounded-lg rounded-tl-none bg-[#DCF8C6] px-2 py-1 text-[10px] text-dark">12 Kasım… 🙏</p>
        </div>
      </div>

      {/* Excel */}
      <div className="absolute right-[4%] top-[14%] w-[46%] max-w-[260px] rotate-2 rounded-xl border border-emerald-700/30 bg-white shadow-lifted">
        <p className="flex items-center gap-1.5 rounded-t-xl bg-emerald-700 px-2.5 py-1.5 text-[10px] font-bold text-white">
          <FileSpreadsheet className="h-3.5 w-3.5" /> kontenjan_SON_FINAL(2).xlsx
        </p>
        <div className="grid grid-cols-4 text-[9px] text-muted">
          {["Tur", "Tarih", "Kişi", "Kalan", "Balon", "12.11", "2", "??", "Efes", "26.11", "4", "11", "Pamuk.", "-", "-", "?"].map(
            (cell, index) => (
              <span key={index} className="border border-border/70 px-1.5 py-1">
                {cell}
              </span>
            )
          )}
        </div>
      </div>

      {/* paper note */}
      <div className="absolute bottom-[10%] left-[8%] w-[36%] max-w-[190px] rotate-3 bg-[#FFF3A8] p-3 shadow-lifted">
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
          <StickyNote className="h-3.5 w-3.5" /> Defter
        </p>
        <p className="mt-1 text-[11px] leading-snug text-amber-900/90">Ayşe hanım — 12 Kasım? Kapora geldi mi? Aramayı unutma!</p>
      </div>

      {/* missed calls */}
      <div className="absolute bottom-[12%] left-[44%] w-[26%] max-w-[150px] -rotate-2 rounded-2xl bg-white p-2.5 shadow-lifted">
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-rose-600">
          <PhoneMissed className="h-3.5 w-3.5" /> 3 cevapsız arama
        </p>
        <p className="mt-1 text-[9px] text-muted">0532 ··· ·· 12</p>
      </div>

      {/* email */}
      <div className="absolute bottom-[7%] right-[4%] w-[30%] max-w-[170px] rotate-[4deg] rounded-xl bg-white p-2.5 shadow-lifted">
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-sky-600">
          <Mail className="h-3.5 w-3.5" /> E-posta
        </p>
        <p className="mt-1 text-[10px] font-semibold leading-snug text-dark">Fiyat teklifi bekliyoruz…</p>
        <p className="text-[9px] text-muted">2 gün önce</p>
      </div>
    </div>
  );
}

/** The "after" half: one tidy Turventa workspace. */
function CleanSide() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#F3F5FF] via-white to-[#E4E9FF]">
      <span className="absolute right-4 top-4 z-10 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-card">
        Turventa ile — tek yerde
      </span>

      <div className="absolute inset-x-[5%] bottom-[8%] top-[17%] grid grid-cols-5 gap-3">
        <div className="col-span-3 rounded-2xl border border-border bg-white p-3.5 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-dark">Rezervasyonlar</p>
            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[9px] font-bold text-brand">Tümü bir arada</span>
          </div>
          <ul className="mt-2.5 space-y-1.5">
            {[
              ["Ayşe K.", "Kapadokya Balon", "Onaylandı", "bg-emerald-50 text-emerald-700"],
              ["Mehmet D.", "Efes Antik Kent", "Bekliyor", "bg-amber-50 text-amber-700"],
              ["Elif S.", "Pamukkale", "Onaylandı", "bg-emerald-50 text-emerald-700"],
              ["Can Y.", "Karadeniz Yayla", "Onaylandı", "bg-emerald-50 text-emerald-700"],
            ].map(([who, tour, status, tone]) => (
              <li key={who} className="flex items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[9px] font-bold text-white">{who[0]}</span>
                <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-dark">
                  {who} · {tour}
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold", tone)}>{status}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-2 flex flex-col gap-3">
          <div className="rounded-2xl border border-border bg-white p-3.5 shadow-card">
            <p className="text-xs font-extrabold text-dark">Kontenjan</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-dark">
              12<span className="text-xs font-semibold text-muted"> / 20 yer</span>
            </p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full w-[40%] rounded-full bg-brand" />
            </div>
          </div>
          <div className="flex-1 rounded-2xl bg-gradient-to-br from-navy to-brand p-3.5 text-white shadow-card">
            <p className="text-[9px] font-semibold uppercase tracking-wider text-white/70">Web siteniz</p>
            <p className="mt-1 text-xs font-extrabold leading-tight">Hayalindeki yolculuk burada başlıyor</p>
            <span className="mt-2 inline-block rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-navy">Yayında</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BeforeAfterSlider() {
  const { ref, visible } = useIsVisible<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const [position, setPosition] = useState(50);
  const [touched, setTouched] = useState(false);
  const draggingRef = useRef(false);

  // drifts back and forth on its own until the visitor grabs it
  useEffect(() => {
    if (!visible || touched || reduced) return;
    let frame = 0;
    const startedAt = performance.now();
    function tick(now: number) {
      setPosition(50 + 34 * Math.sin((now - startedAt) / 1500));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, touched, reduced]);

  function moveTo(clientX: number) {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    setPosition(Math.min(96, Math.max(4, ((clientX - rect.left) / rect.width) * 100)));
  }

  return (
    <div
      ref={ref}
      className="relative mx-auto h-[430px] max-w-5xl cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-3xl border border-border shadow-lifted-lg sm:h-[470px]"
      onPointerDown={(event) => {
        draggingRef.current = true;
        setTouched(true);
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event.clientX);
      }}
      onPointerMove={(event) => {
        if (draggingRef.current) moveTo(event.clientX);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
    >
      <CleanSide />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        <MessySide />
      </div>

      <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-white shadow-[0_0_0_1px_rgba(16,24,40,0.15)]" style={{ left: `${position}%` }}>
        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white text-brand shadow-lifted-lg">
          <GripVertical className="h-5 w-5" />
        </span>
      </div>

      <p
        className={cn(
          "pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-dark/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur transition-opacity duration-500",
          touched ? "opacity-0" : "opacity-100"
        )}
      >
        Sürükleyerek karşılaştırın
      </p>
    </div>
  );
}

export function Comparison() {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);

  return (
    <section id="neden-turventa" className="scroll-mt-20 bg-surface py-20 sm:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Neden Turventa"
          title="Dağınık düzeni, tek bir satış kanalına çevirin"
          subtitle="Bugün farklı araçlarda yürüttüğünüz işlerin hepsi Turventa'da tek ekranda. Çizgiyi sürükleyip farkı görün."
        />

        <div className="mt-12">
          <BeforeAfterSlider />
        </div>

        <div ref={ref} className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CHANGES.map(([before, after], index) => (
            <div
              key={before}
              className={cn(
                "rounded-2xl border border-border bg-white p-4 shadow-subtle transition-all duration-700 hover:-translate-y-1 hover:shadow-lifted",
                inView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
              )}
              style={{ transitionDelay: `${index * 90}ms` }}
            >
              <p className="text-xs text-muted line-through decoration-rose-300">{before}</p>
              <div className="my-2 flex items-center gap-2 text-brand">
                <ArrowRight className="h-4 w-4" />
                <span className="h-px flex-1 bg-gradient-to-r from-brand/40 to-transparent" />
              </div>
              <p className="flex items-start gap-2 text-sm font-bold text-dark">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check className="h-3 w-3" />
                </span>
                {after}
              </p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-4 lg:grid-cols-4">
          {ASSURANCES.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={cn(
                  "rounded-2xl border border-border bg-white p-5 transition-all duration-700 hover:-translate-y-1 hover:shadow-lifted",
                  inView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
                )}
                style={{ transitionDelay: `${600 + index * 110}ms` }}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-bold text-dark">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{item.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
