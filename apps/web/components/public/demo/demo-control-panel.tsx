"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarCheck,
  Check,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogIn,
  Map,
  MapPin,
  Megaphone,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import type { WebsiteDesignDirection, WebsiteTheme } from "@turventa/shared";
import { cn } from "@/lib/utils";
import { demoCustomizationCookie } from "@/lib/demo/constants";
import { CREDITS_NOTE, CreditsList } from "./credits-list";
import { DASHBOARD_DEMO_PATH } from "@/lib/marketing-config";
import { DEMO_PALETTES, type DemoCustomization } from "@/lib/demo/customization";
import type { DemoPanelInfo } from "@/lib/demo/data";

const DIRECTIONS: { id: WebsiteDesignDirection; name: string; text: string }[] = [
  { id: "modern_travel", name: "Modern Travel", text: "Ferah, temiz, güven veren" },
  { id: "premium_travel", name: "Premium Travel", text: "Editoryal, zarif, keskin hatlı" },
  { id: "adventure_discovery", name: "Adventure Discovery", text: "Enerjik, renkli, yuvarlak" },
];

const RADII: { id: NonNullable<DemoCustomization["radius"]>; name: string }[] = [
  { id: "sharp", name: "Keskin" },
  { id: "soft", name: "Yumuşak" },
  { id: "round", name: "Yuvarlak" },
];

function buildFeatures(base: string, firstTourSlug: string | null) {
  const tourBase = firstTourSlug ? `${base}/turlar/${firstTourSlug}` : `${base}/turlar`;
  return [
    { icon: LayoutDashboard, title: "Yönetim paneli demosu", text: "Bu sitenin arkasındaki paneli gezin: rezervasyonlar, raporlar, takvim ve daha fazlası", href: DASHBOARD_DEMO_PATH },
    { icon: Globe, title: "Vitrin ana sayfası", text: "Hero slaytı, arama, güven şeridi, öne çıkan turlar, yaklaşan kalkışlar", href: base },
    { icon: Megaphone, title: "Kampanyalar", text: "Geri sayımlı kampanya panelleri ve indirim kodları", href: `${base}/kampanyalar` },
    { icon: Map, title: "Tur listesi ve filtreler", text: "Kategori çipleri, fiyat/süre filtresi, sıralama", href: `${base}/turlar` },
    { icon: CalendarCheck, title: "Tur detayı", text: "Galeri, program, tarihler, fiyat ve toplam hesabı", href: tourBase },
    { icon: Tag, title: "İndirim koduyla rezervasyon", text: "Formda HOSGELDIN500 kodunu deneyin (demo)", href: `${tourBase}#rezervasyon` },
    { icon: BookOpen, title: "Blog", text: "Kategoriler, etiketler, arama ve yazı detayı", href: `${base}/blog` },
    { icon: MapPin, title: "İletişim ve harita", text: "Tek dokunuşla ara/yaz, konum haritası", href: `${base}/iletisim` },
    { icon: Search, title: "Rezervasyon sorgulama", text: "DEMO-2026 referansıyla örnek rezervasyon", href: `${base}/rezervasyon` },
    { icon: LogIn, title: "Müşteri hesabı", text: "Giriş ve kayıt ekranları", href: `${base}/giris` },
  ];
}

function readCookie(name: string): DemoCustomization {
  try {
    const match = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
    if (!match) return {};
    return JSON.parse(decodeURIComponent(match.split("=")[1])) as DemoCustomization;
  } catch {
    return {};
  }
}

function writeCookie(name: string, value: DemoCustomization) {
  const encoded = encodeURIComponent(JSON.stringify(value));
  document.cookie = `${name}=${encoded}; path=/; max-age=86400; SameSite=Lax`;
}

interface DemoControlPanelProps {
  theme: WebsiteTheme;
  info: DemoPanelInfo;
}

/** Floating "customize this site" panel on the built-in showcase. Choices are
 * kept in a cookie and the server re-renders the whole storefront with the new
 * look, so what the visitor sees is the real theming engine, not a mock-up. */
export function DemoControlPanel({ theme, info }: DemoControlPanelProps) {
  const router = useRouter();
  const cookieName = demoCustomizationCookie(info.slug);
  const features = buildFeatures(`/agency/${info.slug}`, info.firstTourSlug);
  const palettes = info.brand ? [info.brand, ...DEMO_PALETTES] : DEMO_PALETTES;
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"design" | "tour">("design");
  const [showCredits, setShowCredits] = useState(false);

  useEffect(() => {
    // Open once, on a roomy screen, so first-time visitors notice it.
    try {
      if (window.innerWidth >= 1024 && !window.localStorage.getItem("tv_demo_panel_seen")) {
        setOpen(true);
        window.localStorage.setItem("tv_demo_panel_seen", "1");
      }
    } catch {
      // storage unavailable — stay closed
    }
  }, []);

  const direction = theme.designDirection;
  const paletteId = palettes.find((palette) => palette.primary.toLowerCase() === theme.primaryColor.toLowerCase())?.id ?? palettes[0].id;
  const radius: NonNullable<DemoCustomization["radius"]> =
    theme.buttonStyle === "pill" ? "round" : theme.buttonStyle === "square" ? "sharp" : "soft";

  function update(patch: DemoCustomization) {
    const next = { ...readCookie(cookieName), ...patch };
    writeCookie(cookieName, next);
    startTransition(() => router.refresh());
  }

  function reset() {
    document.cookie = `${cookieName}=; path=/; max-age=0`;
    startTransition(() => router.refresh());
  }

  return (
    <>
      <div data-print-hide className="fixed bottom-4 left-4 z-[60] flex flex-col items-start gap-3 sm:bottom-6 sm:left-6">
        {open ? (
          <div className="anim-pop-in w-[calc(100vw-2rem)] max-w-[380px] overflow-hidden rounded-2xl border border-border bg-white text-dark shadow-lifted-lg">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#0B1F4D] to-[#2B4BDB] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span className="text-sm font-bold">Demo Kontrol Paneli</span>
                {isPending ? <span className="text-[11px] text-white/70">uygulanıyor…</span> : null}
              </div>
              <button type="button" aria-label="Paneli kapat" onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-white/15">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex border-b border-border text-sm font-semibold">
              {(
                [
                  ["design", "Tasarımı değiştir"],
                  ["tour", "Özellik turu"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex-1 px-3 py-2.5 transition-colors",
                    tab === id ? "border-b-2 border-[#2563EB] text-[#2563EB]" : "text-muted hover:text-dark"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[min(60vh,460px)] overflow-y-auto p-4">
              {tab === "design" ? (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">Tasarım yönü</p>
                    <div className="mt-2 space-y-2">
                      {DIRECTIONS.map((item) => {
                        const active = item.id === direction;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => update({ direction: item.id })}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all",
                              active ? "border-[#2563EB] bg-[#2563EB]/5 shadow-subtle" : "border-border hover:border-[#2563EB]/40"
                            )}
                          >
                            <span>
                              <span className="block text-sm font-bold">{item.name}</span>
                              <span className="block text-xs text-muted">{item.text}</span>
                            </span>
                            {active ? (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-white">
                                <Check className="h-3 w-3" />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">Renk paleti</p>
                    <div className={cn("mt-2 grid gap-2", info.brand ? "grid-cols-7" : "grid-cols-6")}>
                      {palettes.map((palette) => {
                        const active = palette.id === paletteId;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            title={palette.name}
                            aria-label={palette.name}
                            aria-pressed={active}
                            onClick={() => update({ palette: palette.id })}
                            className={cn(
                              "relative h-10 overflow-hidden rounded-xl border-2 transition-transform hover:scale-105",
                              active ? "border-dark" : "border-transparent"
                            )}
                            style={{ background: `linear-gradient(135deg, ${palette.primary} 55%, ${palette.secondary} 55%)` }}
                          >
                            {active ? <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">Köşe stili</p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {RADII.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => update({ radius: item.id })}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                            item.id === radius ? "border-[#2563EB] bg-[#2563EB]/5 text-[#2563EB]" : "border-border text-muted hover:text-dark"
                          )}
                        >
                          {item.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-dark">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Varsayılan tasarıma dön
                  </button>
                  <p className="text-xs leading-relaxed text-muted">
                    Gerçek hesabınızda aynı ayarları <strong>Web Siten → Tasarım</strong> sayfasından, logonuz ve renkleriniz dahil, yönetirsiniz.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {features.map((feature) => {
                    const Icon = feature.icon;
                    return (
                      <li key={feature.title}>
                        <Link
                          href={feature.href}
                          target={feature.href === DASHBOARD_DEMO_PATH ? "_blank" : undefined}
                          onClick={() => {
                            if (window.innerWidth < 1024) setOpen(false);
                          }}
                          className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                            <Icon className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold">{feature.title}</span>
                            <span className="block text-xs leading-snug text-muted">{feature.text}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border bg-surface px-4 py-2.5">
              <button type="button" onClick={() => setShowCredits(true)} className="text-xs font-semibold text-muted hover:text-dark">
                Fotoğraf kaynakları
              </button>
              <Link href="/register" className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline">
                Kendi sitenizi oluşturun
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0B1F4D] to-[#2B4BDB] px-4 py-3 text-sm font-bold text-white shadow-lifted-lg transition-transform hover:scale-105"
        >
          <Palette className="h-4 w-4" />
          <span className={cn(open && "hidden sm:inline")}>{open ? "Paneli kapat" : "Siteyi özelleştir"}</span>
          {!open ? <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300" /><span className="relative inline-flex h-2 w-2 rounded-full bg-amber-300" /></span> : null}
        </button>
      </div>

      {showCredits ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-dark/50 backdrop-blur-sm" onClick={() => setShowCredits(false)} aria-hidden />
          <div role="dialog" aria-modal="true" className="relative max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-lifted-lg">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-bold text-dark">Fotoğraf kaynakları</h2>
              <button type="button" aria-label="Kapat" onClick={() => setShowCredits(false)} className="rounded-full p-1 text-muted hover:bg-surface">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="px-5 pt-3 text-xs text-muted">{CREDITS_NOTE}</p>
            <CreditsList credits={info.credits} className="max-h-[50vh] space-y-2 overflow-y-auto px-5 py-4" />
          </div>
        </div>
      ) : null}
    </>
  );
}
