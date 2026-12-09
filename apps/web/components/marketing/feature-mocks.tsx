"use client";

import { Check, Mail, Phone, Search, Tag } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { useAnimatedNumber, useStages } from "./use-motion";
import { useMarketingPlans } from "./plans-context";

/** Stylised product screens for the feature tour. Each one plays a short
 * scripted sequence on mount (the tour re-mounts it on every tab change), so
 * the visitor watches the feature work instead of reading about it. All data
 * is sample data. */

function Frame({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-dark/10 bg-white shadow-[0_30px_60px_-24px_rgba(23,37,84,0.45)]">
      <div className="flex items-center gap-3 border-b border-border bg-surface px-3.5 py-2">
        <div className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-300" />
          <span className="h-2 w-2 rounded-full bg-amber-300" />
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
        </div>
        <div className="mx-auto flex h-5 w-full max-w-[240px] items-center justify-center rounded bg-white text-[9px] text-muted shadow-subtle">
          {url}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

function Pill({ children, tone = "neutral", className }: { children: React.ReactNode; tone?: "neutral" | "green" | "amber" | "brand" | "rose"; className?: string }) {
  const tones = {
    neutral: "bg-surface text-muted",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    brand: "bg-brand/10 text-brand",
    rose: "bg-rose-50 text-rose-700",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/* 1 ─ Branded website ─────────────────────────────────────────────── */
export function WebsiteMock() {
  const tours = [
    { name: "Kapadokya Balon Turu", price: 4200, tone: "from-amber-300 via-rose-400 to-brand" },
    { name: "Efes Antik Kent", price: 1850, tone: "from-sky-300 to-brand" },
    { name: "Pamukkale", price: 2100, tone: "from-cyan-200 to-emerald-400" },
  ];
  return (
    <Frame url="turventa.com/agency/gunes-turizm">
      <div className="flex h-full flex-col bg-white">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-navy">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-brand text-[9px] text-white">G</span>
            Güneş Turizm
          </span>
          <span className="flex gap-3 text-[9px] font-medium text-muted">
            <span>Turlar</span>
            <span>Blog</span>
            <span>İletişim</span>
          </span>
        </div>
        <div className="relative bg-gradient-to-br from-navy via-[#2b3f9a] to-brand px-5 pb-8 pt-6">
          <p className="anim-slide-up text-[9px] font-semibold uppercase tracking-widest text-white/70">Güneş Turizm</p>
          <p className="anim-slide-up mt-1 max-w-[200px] text-lg font-extrabold leading-tight text-white" style={{ animationDelay: "120ms" }}>
            Hayalindeki yolculuk burada başlıyor
          </p>
          <div className="anim-slide-up mt-3 flex max-w-[260px] items-center gap-2 rounded-full bg-white p-1 pl-3 shadow-lifted" style={{ animationDelay: "260ms" }}>
            <Search className="h-3 w-3 text-brand" />
            <span className="flex-1 text-[9px] text-muted">Nereye gitmek istersiniz?</span>
            <span className="rounded-full bg-brand px-2.5 py-1 text-[9px] font-semibold text-white">Keşfet</span>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-3 content-start gap-2.5 bg-surface/70 p-3.5">
          {tours.map((tour, index) => (
            <div
              key={tour.name}
              className="anim-slide-up overflow-hidden rounded-lg border border-border bg-white shadow-subtle"
              style={{ animationDelay: `${500 + index * 160}ms` }}
            >
              <div className={cn("h-16 bg-gradient-to-br", tour.tone)} />
              <div className="p-2">
                <p className="truncate text-[10px] font-bold text-dark">{tour.name}</p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-brand">{formatCurrency(tour.price)}</span>
                  <span className="rounded-full bg-brand px-1.5 py-0.5 text-[8px] font-semibold text-white">İncele</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* 2 ─ Tours & departures ──────────────────────────────────────────── */
export function ToursMock() {
  const stage = useStages([500, 1100, 1700, 2400]);
  const departures = [
    { date: "12 Kasım 2026", price: 4200, seats: 20 },
    { date: "26 Kasım 2026", price: 4200, seats: 20 },
    { date: "10 Aralık 2026", price: 4600, seats: 16 },
  ];
  return (
    <Frame url="turventa.com/dashboard/tours/new">
      <div className="grid h-full grid-cols-5 grid-rows-1 gap-3 bg-surface/60 p-4">
        <div className="col-span-3 space-y-2.5 rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-bold text-dark">Tur bilgileri</p>
          {[
            ["Tur adı", "Kapadokya Balon Turu"],
            ["Konum", "Nevşehir"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[9px] font-medium text-muted">{label}</p>
              <div className="mt-0.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-dark">{value}</div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Süre", "2 Gün 1 Gece"],
              ["Fiyat", "₺4.200"],
              ["Kategori", "Kültür"],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-[9px] font-medium text-muted">{label}</p>
                <div className="mt-0.5 truncate rounded-md border border-border bg-surface px-2 py-1.5 text-[10px] font-medium text-dark">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-2 flex flex-col rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-bold text-dark">Kalkış tarihleri</p>
          <ul className="mt-2 flex-1 space-y-1.5">
            {departures.map((departure, index) =>
              stage > index ? (
                <li key={departure.date} className="anim-row-in rounded-lg border border-brand/20 bg-brand/5 px-2.5 py-1.5">
                  <p className="text-[10px] font-bold text-dark">{departure.date}</p>
                  <p className="text-[9px] text-muted">
                    {formatCurrency(departure.price)} · {departure.seats} kontenjan
                  </p>
                </li>
              ) : null
            )}
          </ul>
          <div
            className={cn(
              "mt-2 flex h-8 items-center justify-center gap-1.5 rounded-lg text-[10px] font-bold text-white transition-colors duration-500",
              stage >= 4 ? "bg-emerald-500" : "bg-brand"
            )}
          >
            {stage >= 4 ? (
              <>
                <Check className="h-3.5 w-3.5" /> Yayında
              </>
            ) : (
              "Yayınla"
            )}
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 3 ─ Bookings ────────────────────────────────────────────────────── */
export function BookingsMock() {
  const stage = useStages([700, 1700, 2600]);
  const seats = stage >= 1 ? 12 : 14;
  const seatValue = useAnimatedNumber(seats, 600, true);
  const rows = [
    { who: "Mehmet D.", tour: "Efes Antik Kent", status: "Onaylandı", tone: "green" as const },
    { who: "Elif S.", tour: "Pamukkale", status: "Onaylandı", tone: "green" as const },
  ];
  return (
    <Frame url="turventa.com/dashboard/bookings">
      <div className="grid h-full grid-cols-5 grid-rows-1 gap-3 bg-surface/60 p-4">
        <div className="col-span-3 rounded-xl border border-border bg-white p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-dark">Rezervasyonlar</p>
            <Pill tone="brand">Tümü</Pill>
          </div>
          <ul className="mt-2.5 space-y-1.5">
            {stage >= 1 ? (
              <li key="new" className="anim-row-in flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-2.5 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[9px] font-bold text-white">A</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold text-dark">Ayşe K. · Kapadokya Balon Turu</span>
                  <span className="block text-[9px] text-muted">2 kişi · {formatCurrency(8400)}</span>
                </span>
                <Pill tone={stage >= 3 ? "green" : "amber"} className="transition-colors duration-500">
                  {stage >= 3 ? "Onaylandı" : "Bekliyor"}
                </Pill>
              </li>
            ) : (
              <li className="rounded-lg border border-dashed border-border px-2.5 py-3 text-center text-[9px] text-muted">Yeni talep bekleniyor…</li>
            )}
            {rows.map((row) => (
              <li key={row.who} className="flex items-center gap-2 rounded-lg bg-surface px-2.5 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy/80 text-[9px] font-bold text-white">{row.who[0]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold text-dark">
                    {row.who} · {row.tour}
                  </span>
                </span>
                <Pill tone={row.tone}>{row.status}</Pill>
              </li>
            ))}
          </ul>
          {stage >= 2 ? (
            <div className="anim-slide-up mt-2.5 flex gap-1.5">
              <span className="rounded-md bg-emerald-500 px-2.5 py-1 text-[9px] font-bold text-white">Onayla</span>
              <span className="rounded-md border border-border px-2.5 py-1 text-[9px] font-semibold text-muted">Reddet</span>
              <span className="rounded-md border border-border px-2.5 py-1 text-[9px] font-semibold text-muted">Ödeme ekle</span>
            </div>
          ) : null}
        </div>

        <div className="col-span-2 rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-bold text-dark">Kalkış kontenjanı</p>
          <p className="mt-0.5 text-[9px] text-muted">Kapadokya · 12 Kasım</p>
          <p className="mt-3 text-2xl font-extrabold tabular-nums text-dark">
            {Math.round(seatValue)}
            <span className="text-xs font-semibold text-muted"> / 20 yer</span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand to-brand-soft transition-all duration-700"
              style={{ width: `${((20 - seats) / 20) * 100}%` }}
            />
          </div>
          <p className="mt-2 text-[9px] leading-snug text-muted">
            Talep gelince kontenjan otomatik kilitlenir — fazla satış olmaz.
          </p>
        </div>
      </div>
    </Frame>
  );
}

/* 4 ─ CRM ─────────────────────────────────────────────────────────── */
export function CrmMock() {
  const stage = useStages([500, 1100, 1700]);
  const spend = useAnimatedNumber(stage >= 1 ? 21600 : 0, 900, true);
  const customers = [
    { name: "Ayşe Kaya", tag: "VIP", tone: "amber" as const },
    { name: "Mehmet Demir", tag: "Tekrar", tone: "green" as const },
    { name: "Elif Sönmez", tag: "Yeni", tone: "brand" as const },
    { name: "Can Yıldız", tag: "Yeni", tone: "brand" as const },
  ];
  const timeline = [
    "Rezervasyon oluşturuldu · Kapadokya",
    "Telefon görüşmesi — programı sordu",
    "Görev: 3 gün sonra tekrar ara",
  ];
  return (
    <Frame url="turventa.com/dashboard/customers">
      <div className="grid h-full grid-cols-5 grid-rows-1 gap-3 bg-surface/60 p-4">
        <div className="col-span-2 rounded-xl border border-border bg-white p-3">
          <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1.5 text-[9px] text-muted">
            <Search className="h-3 w-3" /> Müşteri ara
          </div>
          <ul className="mt-2 space-y-1">
            {customers.map((customer, index) => (
              <li
                key={customer.name}
                className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5", index === 0 ? "bg-brand/10" : "")}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-navy text-[8px] font-bold text-white">{customer.name[0]}</span>
                <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-dark">{customer.name}</span>
                <Pill tone={customer.tone}>{customer.tag}</Pill>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-3 rounded-xl border border-border bg-white p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-navy text-sm font-bold text-white">A</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-dark">Ayşe Kaya</p>
              <p className="flex items-center gap-2 text-[9px] text-muted">
                <Phone className="h-2.5 w-2.5" /> 0532 000 00 00 <Mail className="h-2.5 w-2.5" /> ayse@ornek.com
              </p>
            </div>
            <div className="text-right">
              <p className="text-[8px] text-muted">Toplam harcama</p>
              <p className="text-sm font-extrabold tabular-nums text-brand">{formatCurrency(Math.round(spend))}</p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
            {timeline.map((item, index) =>
              stage > index ? (
                <li key={item} className="anim-row-in flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  <span className="text-[10px] leading-snug text-dark">{item}</span>
                </li>
              ) : null
            )}
          </ul>
        </div>
      </div>
    </Frame>
  );
}

/* 5 ─ Campaigns ───────────────────────────────────────────────────── */
export function CampaignsMock() {
  const stage = useStages([600, 1400, 2200]);
  const price = useAnimatedNumber(stage >= 3 ? 3570 : 4200, 800, true);
  return (
    <Frame url="turventa.com/dashboard/campaigns/new">
      <div className="grid h-full grid-cols-5 grid-rows-1 gap-3 bg-surface/60 p-4">
        <div className="col-span-3 space-y-2.5 rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-bold text-dark">Yeni kampanya</p>
          <div>
            <p className="text-[9px] font-medium text-muted">Kampanya adı</p>
            <div className="mt-0.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-dark">Yaz Erken Rezervasyon</div>
          </div>
          <div>
            <p className="text-[9px] font-medium text-muted">İndirim türü</p>
            <div className="mt-0.5 inline-flex rounded-lg border border-border bg-surface p-0.5">
              <span className={cn("rounded-md px-3 py-1 text-[10px] font-semibold transition-colors", stage >= 1 ? "bg-brand text-white" : "text-muted")}>Yüzde %15</span>
              <span className="rounded-md px-3 py-1 text-[10px] font-semibold text-muted">Sabit tutar</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <p className="text-[9px] font-medium text-muted">Geçerlilik</p>
              <div className="mt-0.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[10px] font-medium text-dark">1 Haz – 31 Ağu</div>
            </div>
            {stage >= 2 ? (
              <div className="anim-pop-in">
                <p className="text-[9px] font-medium text-muted">İndirim kodu</p>
                <div className="mt-0.5 inline-flex items-center gap-1 rounded-md border border-dashed border-brand/50 bg-brand/5 px-2.5 py-1.5 font-mono text-[10px] font-bold text-brand">
                  <Tag className="h-3 w-3" /> YAZ2027
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="col-span-2 flex flex-col rounded-xl border border-border bg-white p-3">
          <p className="text-[9px] font-semibold uppercase tracking-wide text-muted">Sitede böyle görünür</p>
          <div className="relative mt-2 overflow-hidden rounded-lg border border-border">
            <div className="h-16 bg-gradient-to-br from-amber-300 via-rose-400 to-brand" />
            {stage >= 3 ? (
              <span className="anim-pop-in absolute left-1.5 top-1.5 rounded-full bg-rose-600 px-2 py-0.5 text-[8px] font-bold text-white">%15 indirim</span>
            ) : null}
            <div className="p-2">
              <p className="text-[10px] font-bold text-dark">Kapadokya Balon Turu</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                {stage >= 3 ? <span className="text-[9px] text-muted line-through">{formatCurrency(4200)}</span> : null}
                <span className="text-sm font-extrabold tabular-nums text-brand">{formatCurrency(Math.round(price))}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 6 ─ Reports ─────────────────────────────────────────────────────── */
export function ReportsMock() {
  const bars = [38, 52, 44, 66, 58, 82, 94];
  const days = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const total = useAnimatedNumber(412800, 1400, true);
  const tours = [
    { name: "Kapadokya Balon", value: 86 },
    { name: "Efes Antik Kent", value: 62 },
    { name: "Pamukkale", value: 48 },
  ];
  return (
    <Frame url="turventa.com/dashboard/reports">
      <div className="h-full space-y-3 bg-surface/60 p-4">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            ["Toplam satış", formatCurrency(Math.round(total))],
            ["Rezervasyon", "148"],
            ["Onay oranı", "%91"],
          ].map(([label, value], index) => (
            <div key={label} className={cn("rounded-xl border p-2.5", index === 0 ? "border-brand/20 bg-brand/5" : "border-border bg-white")}>
              <p className="text-[9px] font-medium text-muted">{label}</p>
              <p className={cn("mt-1 truncate text-sm font-extrabold tabular-nums", index === 0 ? "text-brand" : "text-dark")}>{value}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2.5">
          <div className="col-span-3 rounded-xl border border-border bg-white p-3">
            <p className="text-[10px] font-bold text-dark">Haftalık satış</p>
            <div className="mt-2 flex h-[92px] items-end gap-2">
              {bars.map((bar, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="anim-bar w-full rounded-t-md bg-gradient-to-t from-brand to-brand-soft"
                    style={{ height: `${bar}%`, animationDelay: `${index * 90}ms` }}
                  />
                  <span className="text-[8px] text-muted">{days[index]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-border bg-white p-3">
            <p className="text-[10px] font-bold text-dark">En çok satan turlar</p>
            <ul className="mt-2.5 space-y-2.5">
              {tours.map((tour, index) => (
                <li key={tour.name}>
                  <div className="flex justify-between text-[9px] font-semibold text-dark">
                    <span>{tour.name}</span>
                    <span className="text-muted">%{tour.value}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full origin-left rounded-full bg-brand"
                      style={{
                        width: `${tour.value}%`,
                        animation: `tab-progress 0.9s cubic-bezier(0.16,1,0.3,1) ${300 + index * 150}ms both`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* 7 ─ Team & permissions ──────────────────────────────────────────── */
export function TeamMock() {
  const stage = useStages([600, 1200, 1800, 2400]);
  // The seat counter shows the recommended plan's real user limit, not a made-up one.
  const { featured } = useMarketingPlans();
  const members = stage >= 4 ? 3 : 2;
  const seatLimit = featured?.maxUsers ?? null;
  const seatText = featured ? `${members} / ${seatLimit === null ? "∞" : seatLimit}` : `${members} kişi`;
  const seatWidth = seatLimit ? Math.min(100, Math.round((members / seatLimit) * 100)) : 25;
  const modules = [
    { label: "Rezervasyonlar", level: stage >= 1 ? 2 : 0 },
    { label: "Turlar", level: stage >= 2 ? 1 : 0 },
    { label: "Müşteriler", level: stage >= 3 ? 2 : 0 },
    { label: "Raporlar", level: 0 },
    { label: "Web sitesi", level: 0 },
  ];
  const levels = ["Yok", "Görüntüleme", "Tam yetki"];
  return (
    <Frame url="turventa.com/dashboard/ekip">
      <div className="grid h-full grid-cols-5 grid-rows-1 gap-3 bg-surface/60 p-4">
        <div className="col-span-2 rounded-xl border border-border bg-white p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-dark">Ekibiniz</p>
            <Pill tone="brand">{seatText}</Pill>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${seatWidth}%` }} />
          </div>
          <ul className="mt-3 space-y-1.5">
            {[
              ["Siz", "Ana Yönetici", true],
              ["Ayşe R.", "Rezervasyon Sorumlusu", false],
              ...(stage >= 4 ? [["Mehmet D.", "İçerik Editörü", false]] : []),
            ].map(([name, role, owner], index) => (
              <li
                key={String(name)}
                className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5", index === 1 ? "bg-brand/10" : "bg-surface", index === 2 && "anim-row-in")}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[9px] font-bold text-white">{String(name)[0]}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-bold text-dark">{String(name)}</span>
                  <span className="block truncate text-[8px] text-muted">{String(role)}</span>
                </span>
                {owner ? <Pill tone="brand" className="ml-auto">Tüm yetki</Pill> : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-3 rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-bold text-dark">Ayşe R. — erişim yetkileri</p>
          <ul className="mt-2 divide-y divide-border">
            {modules.map((module) => (
              <li key={module.label} className="flex items-center justify-between gap-2 py-1.5">
                <span className="text-[10px] font-semibold text-dark">{module.label}</span>
                <span className="inline-flex rounded-md border border-border bg-surface p-0.5">
                  {levels.map((label, index) => (
                    <span
                      key={label}
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[8px] font-semibold transition-all duration-500",
                        module.level === index ? (index === 0 ? "bg-white text-dark shadow-subtle" : "bg-brand text-white") : "text-muted"
                      )}
                    >
                      {label}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Frame>
  );
}

