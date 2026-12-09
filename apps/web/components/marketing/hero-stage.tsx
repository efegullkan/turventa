"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CalendarCheck, CheckCircle2, LayoutGrid, Map, Megaphone, BarChart3, Users } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { useAnimatedNumber, useIsVisible, useReducedMotion } from "./use-motion";

interface Booking {
  id: number;
  tour: string;
  who: string;
  pax: string;
  amount: number;
  status: "pending" | "confirmed";
}

const POOL: Omit<Booking, "id" | "status">[] = [
  { tour: "Kapadokya Balon Turu", who: "Ayşe K.", pax: "2 kişi", amount: 4200 },
  { tour: "Efes Antik Kent Turu", who: "Mehmet D.", pax: "1 kişi", amount: 1850 },
  { tour: "Pamukkale & Hierapolis", who: "Elif S.", pax: "4 kişi", amount: 8400 },
  { tour: "Karadeniz Yayla Turu", who: "Can Y.", pax: "2 kişi", amount: 7400 },
  { tour: "Ege Tekne Turu", who: "Zeynep A.", pax: "3 kişi", amount: 5100 },
  { tour: "Mardin Kültür Turu", who: "Burak T.", pax: "2 kişi", amount: 6200 },
];

const SIDEBAR_ICONS = [LayoutGrid, CalendarCheck, Map, Users, Megaphone, BarChart3];

const INITIAL: Booking[] = [
  { id: -3, ...POOL[3], status: "confirmed" },
  { id: -2, ...POOL[4], status: "confirmed" },
  { id: -1, ...POOL[5], status: "pending" },
];

const BASE_SALES = 148200;

/** The hero's centrepiece: a stylised Turventa panel that behaves like the
 * real thing — requests arrive, the oldest gets approved, sales and the
 * request counter tick up, and the chart draws itself. Everything is purely
 * visual (sample data, no network). */
export function HeroStage() {
  const { ref, visible } = useIsVisible<HTMLDivElement>(0.15);
  const reduced = useReducedMotion();
  const [rows, setRows] = useState<Booking[]>(INITIAL);
  const [sales, setSales] = useState(BASE_SALES);
  const [requests, setRequests] = useState(12);
  const [toast, setToast] = useState<Booking | null>(null);
  const nextRef = useRef(0);

  useEffect(() => {
    if (!visible || reduced) return;

    function arrive() {
      const index = nextRef.current % POOL.length;
      const incoming: Booking = { id: nextRef.current, ...POOL[index], status: "pending" };
      nextRef.current += 1;

      setRows((current) => {
        // approve the oldest still-pending request, then add the new one on top
        const approved = [...current];
        for (let i = approved.length - 1; i >= 0; i -= 1) {
          if (approved[i].status === "pending") {
            approved[i] = { ...approved[i], status: "confirmed" };
            break;
          }
        }
        return [incoming, ...approved].slice(0, 4);
      });
      setSales((current) => current + incoming.amount);
      setRequests((current) => current + 1);
      setToast(incoming);
    }

    const first = setTimeout(arrive, 1400);
    const timer = setInterval(arrive, 3600);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [visible, reduced]);

  useEffect(() => {
    if (!toast) return;
    const hide = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(hide);
  }, [toast]);

  const salesValue = useAnimatedNumber(sales, 900, true);
  const requestValue = useAnimatedNumber(requests, 600, true);

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[660px] pb-10 pt-4 sm:pb-12">
      {/* glow behind the window */}
      <div
        aria-hidden
        className="absolute inset-x-6 top-10 -z-10 h-[75%] rounded-full bg-brand/25 blur-3xl"
      />

      <div className="overflow-hidden rounded-2xl border border-dark/10 bg-white shadow-[0_40px_90px_-24px_rgba(23,37,84,0.45)]">
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          </div>
          <div className="mx-auto flex h-6 w-full max-w-[260px] items-center justify-center rounded-md bg-white text-[10px] text-muted shadow-subtle">
            turventa.com/dashboard
          </div>
          <Bell className="h-3.5 w-3.5 text-muted" />
        </div>

        <div className="flex">
          <div className="hidden w-12 shrink-0 flex-col items-center gap-2.5 border-r border-border bg-white py-4 sm:flex">
            {SIDEBAR_ICONS.map((Icon, index) => (
              <span
                key={index}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg",
                  index === 0 ? "bg-brand/10 text-brand" : "text-muted/70"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1 space-y-3 bg-surface/60 p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-dark">Genel Bakış</p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                Canlı
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <Kpi label="Bu ay satış" value={formatCurrency(Math.round(salesValue))} accent />
              <Kpi label="Talepler" value={Math.round(requestValue).toLocaleString("tr-TR")} />
              <Kpi label="Doluluk" value="%86" />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              <div className="rounded-xl border border-border bg-white p-3 sm:col-span-2">
                <p className="text-[10px] font-medium text-muted">Satış grafiği</p>
                <SalesChart />
              </div>

              <div className="rounded-xl border border-border bg-white p-3 sm:col-span-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-medium text-muted">Rezervasyon talepleri</p>
                  <span className="rounded-full bg-brand/10 px-1.5 py-0.5 text-[9px] font-semibold text-brand">Son 4</span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {rows.map((row) => (
                    <li
                      key={row.id}
                      className="anim-row-in flex items-center gap-2.5 rounded-lg bg-surface px-2.5 py-1.5"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-[9px] font-semibold text-white">
                        {row.who.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-dark">{row.tour}</span>
                        <span className="block truncate text-[9px] text-muted">
                          {row.who} · {row.pax}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold transition-colors duration-500",
                          row.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                        )}
                      >
                        {row.status === "confirmed" ? "Onaylandı" : "Bekliyor"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* incoming-request toast */}
      <div className="pointer-events-none absolute -top-1 right-2 w-[230px] sm:-right-5 sm:top-6">
        {toast ? (
          <div
            key={toast.id}
            className="anim-toast-in flex items-center gap-2.5 rounded-xl border border-border bg-white px-3 py-2.5 shadow-lifted-lg"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Bell className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold text-dark">Yeni rezervasyon talebi</span>
              <span className="block truncate text-[10px] text-muted">{toast.tour}</span>
            </span>
          </div>
        ) : null}
      </div>

      {/* the storefront that customers see */}
      <div className="anim-float-y absolute -bottom-2 -left-4 hidden w-[124px] sm:block lg:-left-14 lg:w-[140px]">
        <div className="rounded-[22px] border-[5px] border-dark bg-white p-1 shadow-[0_24px_50px_-14px_rgba(16,24,40,0.55)]">
          <div className="overflow-hidden rounded-[16px]">
            <div className="bg-gradient-to-br from-navy to-brand px-2.5 pb-3 pt-3">
              <p className="text-[7px] font-medium uppercase tracking-wider text-white/70">Acenteniz</p>
              <p className="mt-0.5 text-[10px] font-bold leading-tight text-white">Kapadokya&apos;ya açılan vitrin</p>
            </div>
            <div className="space-y-1.5 bg-white p-2">
              {["Balon Turu", "Efes Antik Kent"].map((name, index) => (
                <div key={name} className="flex items-center gap-1.5 rounded-md border border-border p-1">
                  <span
                    className={cn("h-6 w-6 rounded", index === 0 ? "bg-gradient-to-br from-amber-300 to-rose-400" : "bg-gradient-to-br from-sky-300 to-brand")}
                  />
                  <span className="text-[8px] font-semibold leading-tight text-dark">{name}</span>
                </div>
              ))}
              <div className="rounded-md bg-brand py-1 text-center text-[8px] font-semibold text-white">Rezervasyon Yap</div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
        Örnek ekran — veriler temsilidir
      </p>
    </div>
  );
}

function Kpi({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-xl border p-2.5", accent ? "border-brand/20 bg-brand/5" : "border-border bg-white")}>
      <p className="text-[9px] font-medium text-muted">{label}</p>
      <p className={cn("mt-1 truncate text-sm font-bold tabular-nums sm:text-base", accent ? "text-brand" : "text-dark")}>
        {value}
      </p>
    </div>
  );
}

function SalesChart() {
  return (
    <svg viewBox="0 0 200 90" className="mt-2 h-[88px] w-full" aria-hidden>
      <defs>
        <linearGradient id="hero-chart-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4F6BFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#4F6BFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[20, 45, 70].map((y) => (
        <line key={y} x1="0" x2="200" y1={y} y2={y} stroke="#E4E7EC" strokeWidth="0.6" strokeDasharray="2 3" />
      ))}
      <path
        d="M0 70 C18 66 28 52 48 54 S78 36 98 38 S128 22 150 24 S184 10 200 8 L200 90 L0 90 Z"
        fill="url(#hero-chart-fill)"
        className="anim-slide-up"
        style={{ animationDelay: "0.8s" }}
      />
      <path
        d="M0 70 C18 66 28 52 48 54 S78 36 98 38 S128 22 150 24 S184 10 200 8"
        fill="none"
        stroke="#4F6BFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
        className="anim-draw"
      />
      <circle cx="198" cy="8" r="3.4" fill="#4F6BFF" />
      <circle cx="198" cy="8" r="7" fill="#4F6BFF" opacity="0.2" className="anim-soft-pulse" />
    </svg>
  );
}
