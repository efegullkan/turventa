"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bell,
  CalendarCheck,
  Check,
  Globe,
  Lock,
  Map,
  Megaphone,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  BookingsMock,
  CampaignsMock,
  CrmMock,
  ReportsMock,
  TeamMock,
  ToursMock,
  WebsiteMock,
} from "./feature-mocks";
import { SectionHeading } from "./section-heading";
import { limitText, useMarketingPlans } from "./plans-context";
import { useCycle, useIsVisible, useReducedMotion } from "./use-motion";

const CYCLE_MS = 8500;

interface Floater {
  icon: LucideIcon;
  title: string;
  text: string;
  position: string;
  delay: number;
}

const FEATURES = [
  {
    id: "web",
    icon: Globe,
    tab: "Web siteniz",
    accent: "#4F6BFF",
    title: "Kendi markanızla hazır satış siteniz",
    text: "Kayıt olduğunuz anda logonuz ve renklerinizle çalışan bir web siteniz olur. Turlarınız, galeriler ve rezervasyon butonu hazırdır.",
    points: ["Teknik kurulum veya ajans gerekmez", "Üç farklı tasarım yönü, her biri mobil uyumlu", "Yayınladığınız tur anında sitede görünür"],
    Mock: WebsiteMock,
    cursor: { from: ["8%", "82%"], to: ["46%", "37%"] },
    floaters: [
      { icon: Sparkles, title: "Site hazır", text: "Kayıt anında yayında", position: "-left-2 top-10 sm:-left-10", delay: 1800 },
      { icon: Globe, title: "Mobil uyumlu", text: "Her ekranda kusursuz", position: "-right-2 bottom-12 sm:-right-10", delay: 2600 },
    ] as Floater[],
  },
  {
    id: "tours",
    icon: Map,
    tab: "Tur yönetimi",
    accent: "#0EA5A4",
    title: "Tur ve kalkış tarihlerini dakikalar içinde girin",
    text: "Süre (gün/gece), fiyat, kontenjan ve kalkış tarihlerini tek formdan yönetin. Kendi tur kategorilerinizi oluşturun.",
    points: ["Her kalkışa ayrı tarih, fiyat ve kontenjan", "Yetişkin ve çocuk fiyatı", "Taslak olarak hazırlayın, hazır olunca yayınlayın"],
    Mock: ToursMock,
    cursor: { from: ["10%", "30%"], to: ["80%", "86%"] },
    floaters: [
      { icon: Check, title: "Yayına alındı", text: "Sitenizde satışta", position: "-right-2 top-8 sm:-right-10", delay: 3000 },
      { icon: Tag, title: "3 kalkış tarihi", text: "Ayrı fiyat ve kontenjan", position: "-left-2 bottom-10 sm:-left-10", delay: 2000 },
    ] as Floater[],
  },
  {
    id: "bookings",
    icon: CalendarCheck,
    tab: "Rezervasyon",
    accent: "#F59E0B",
    title: "Talepler tek akışta, kontenjan kendiliğinden kilitlenir",
    text: "Müşteri sitenizden talep gönderdiğinde kontenjan ayrılır ve talep panelinize düşer. Siz onaylar, reddeder veya ödeme kaydı eklersiniz.",
    points: ["WhatsApp ve telefon notlarına son", "Her durum değişikliği kayıt altında", "CSV ile dışa aktarın"],
    Mock: BookingsMock,
    cursor: { from: ["6%", "90%"], to: ["19%", "66%"] },
    floaters: [
      { icon: Bell, title: "Yeni talep", text: "Kapadokya · 2 kişi", position: "-right-2 top-6 sm:-right-10", delay: 900 },
      { icon: Lock, title: "Kontenjan kilitlendi", text: "20 yerden 8'i dolu", position: "-left-2 bottom-8 sm:-left-12", delay: 2300 },
    ] as Floater[],
  },
  {
    id: "crm",
    icon: Users,
    tab: "Müşteri takibi",
    accent: "#8B5CF6",
    title: "Her müşteriyi tanıyın, doğru zamanda tekrar ulaşın",
    text: "Her rezervasyon müşteri kaydı oluşturur. Notlarınızı, görüşmelerinizi ve takip görevlerinizi müşterinin geçmişiyle birlikte tutun.",
    points: ["Yeni, tekrar eden ve VIP müşteri segmentleri", "Görüşme notu ve hatırlatıcı görevler", "Müşteri başına toplam harcama"],
    Mock: CrmMock,
    cursor: { from: ["8%", "88%"], to: ["20%", "30%"] },
    floaters: [
      { icon: Users, title: "Tekrar eden müşteri", text: "3. rezervasyonu", position: "-right-2 top-10 sm:-right-10", delay: 1600 },
      { icon: Bell, title: "Hatırlatıcı", text: "3 gün sonra ara", position: "-left-2 bottom-10 sm:-left-10", delay: 2600 },
    ] as Floater[],
  },
  {
    id: "campaigns",
    icon: Megaphone,
    tab: "Kampanyalar",
    accent: "#EF4444",
    title: "İndirim oluşturun, sitenizde kendiliğinden yayınlansın",
    text: "Yüzde veya sabit tutarlı indirim tanımlayın, isterseniz kodla sınırlayın. Kampanya, tur kartlarında ve ana sayfada otomatik görünür.",
    points: ["Tarih aralığı, kullanım limiti ve kod desteği", "Fiyat sitede indirimli olarak gösterilir", "Hangi kampanya ne kadar sattı — raporlarda"],
    Mock: CampaignsMock,
    cursor: { from: ["10%", "85%"], to: ["31%", "41%"] },
    floaters: [
      { icon: Megaphone, title: "Sitede yayında", text: "Banner ve tur kartı", position: "-right-2 top-8 sm:-right-10", delay: 2400 },
      { icon: TrendingUp, title: "%15 indirim", text: "Fiyat otomatik güncellendi", position: "-left-2 bottom-10 sm:-left-12", delay: 3000 },
    ] as Floater[],
  },
  {
    id: "reports",
    icon: BarChart3,
    tab: "Raporlar",
    accent: "#2563EB",
    title: "Neyin sattığını Excel'e gerek kalmadan görün",
    text: "Satış trendini, en çok satan turları, kampanya ve trafik kaynağı performansını gerçek rezervasyon verinizden izleyin.",
    points: ["Satış, onay oranı ve tur performansı", "Kampanya ve kaynak analizi", "Raporu CSV olarak indirin"],
    Mock: ReportsMock,
    cursor: { from: ["8%", "20%"], to: ["58%", "62%"] },
    floaters: [
      { icon: TrendingUp, title: "Satışlar yükselişte", text: "Hafta sonu zirve", position: "-right-2 top-6 sm:-right-10", delay: 1800 },
      { icon: BarChart3, title: "CSV hazır", text: "Tek tıkla indir", position: "-left-2 bottom-8 sm:-left-10", delay: 2800 },
    ] as Floater[],
  },
  {
    id: "team",
    icon: ShieldCheck,
    tab: "Ekip ve yetki",
    accent: "#10B981",
    title: "Ekibinize hesap açın, neyi göreceklerine siz karar verin",
    text: "Çalışanlarınıza kendi hesaplarını verin. Her bölüm için erişim yok, görüntüleme veya tam yetki seçin; değişiklik anında geçerli olur.",
    points: ["Rezervasyon sorumlusu, içerik editörü gibi hazır roller", "İstediğiniz an devre dışı bırakın", "Kullanıcı sayısı planınıza göre belirlenir"],
    Mock: TeamMock,
    cursor: { from: ["10%", "88%"], to: ["88%", "43%"] },
    floaters: [
      { icon: ShieldCheck, title: "Yetki anında geçerli", text: "Oturum açıkken bile", position: "-right-2 top-8 sm:-right-10", delay: 2000 },
      { icon: Users, title: "Plan limiti", text: "{users}", position: "-left-2 bottom-10 sm:-left-10", delay: 2800 },
    ] as Floater[],
  },
];

export function FeatureTour() {
  const { featured } = useMarketingPlans();
  const usersText = featured ? `${featured.name}: ${limitText(featured.maxUsers)} kullanıcı` : "Plana göre kullanıcı limiti";
  const { ref, visible } = useIsVisible<HTMLDivElement>(0.25);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useCycle(FEATURES.length, CYCLE_MS, visible && !paused);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const active = FEATURES[index];
  const Mock = active.Mock;

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -y * 6, y: x * 8 });
  }

  return (
    <section id="ozellikler" className="scroll-mt-20 bg-surface py-20 sm:py-28">
      <div className="container">
        <SectionHeading
          eyebrow="Özellikler"
          title="Acentenizin ihtiyacı olan her şey tek panelde"
          subtitle="Sekmelere tıklayın ya da kendiliğinden ilerlemesini izleyin — her özelliğin gerçekte nasıl çalıştığını görün."
        />

        <div
          ref={ref}
          className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-10"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* tab list — desktop */}
          <div className="hidden flex-col gap-2 lg:flex">
            {FEATURES.map((feature, featureIndex) => {
              const Icon = feature.icon;
              const isActive = featureIndex === index;
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => setIndex(featureIndex)}
                  aria-pressed={isActive}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300",
                    isActive ? "border-brand/30 bg-white shadow-lifted" : "border-transparent hover:border-border hover:bg-white/70"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                        isActive ? "text-white" : "bg-white text-muted shadow-subtle group-hover:text-brand"
                      )}
                      style={isActive ? { backgroundColor: feature.accent } : undefined}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className={cn("text-sm font-bold transition-colors", isActive ? "text-dark" : "text-muted group-hover:text-dark")}>
                      {feature.tab}
                    </span>
                  </div>

                  <div
                    className={cn(
                      "grid transition-all duration-500 ease-out",
                      isActive ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="text-[15px] font-bold leading-snug text-dark">{feature.title}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.text}</p>
                      <ul className="mt-3 space-y-1.5">
                        {feature.points.map((point) => (
                          <li key={point} className="flex items-start gap-2 text-sm text-dark">
                            <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: feature.accent }} />
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {isActive && !reduced ? (
                    <span
                      key={`${feature.id}-${index}`}
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left"
                      style={{
                        backgroundColor: feature.accent,
                        animation: `tab-progress ${CYCLE_MS}ms linear forwards`,
                        animationPlayState: paused ? "paused" : "running",
                      }}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* tab pills — mobile / tablet */}
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">
            {FEATURES.map((feature, featureIndex) => {
              const Icon = feature.icon;
              const isActive = featureIndex === index;
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => setIndex(featureIndex)}
                  aria-pressed={isActive}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    isActive ? "border-transparent text-white" : "border-border bg-white text-muted"
                  )}
                  style={isActive ? { backgroundColor: feature.accent } : undefined}
                >
                  <Icon className="h-4 w-4" />
                  {feature.tab}
                </button>
              );
            })}
          </div>

          {/* stage */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div
              ref={stageRef}
              className="relative px-3 py-6 sm:px-10 sm:py-10"
              onPointerMove={handleMove}
              onPointerLeave={() => setTilt({ x: 0, y: 0 })}
            >
              {/* accent backdrop */}
              <div
                aria-hidden
                className="absolute inset-0 overflow-hidden rounded-[2rem] border border-white/70 shadow-lifted transition-colors duration-700"
                style={{ background: `linear-gradient(135deg, ${active.accent}1F, #ffffff 55%, ${active.accent}33)` }}
              >
                <div
                  className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(23,37,84,0.12)_1px,transparent_1px)] [background-size:20px_20px]"
                  style={{ maskImage: "radial-gradient(80% 80% at 50% 45%, black, transparent)" }}
                />
                <div
                  className="absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl transition-colors duration-700"
                  style={{ backgroundColor: `${active.accent}40` }}
                />
                <div
                  className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full blur-3xl transition-colors duration-700"
                  style={{ backgroundColor: `${active.accent}26` }}
                />
              </div>

              <div
                key={active.id}
                className="relative"
                style={{
                  transform: `perspective(1400px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                  transition: "transform 0.25s ease-out",
                }}
              >
                <div className="anim-slide-up relative aspect-[16/12.5] w-full sm:aspect-[16/11]">
                  <Mock />

                  {/* a guiding cursor that "uses" the screen */}
                  {!reduced ? (
                    <>
                      <span
                        aria-hidden
                        className="anim-ripple pointer-events-none absolute z-20 h-8 w-8 rounded-full border-2"
                        style={{ left: active.cursor.to[0], top: active.cursor.to[1], borderColor: active.accent }}
                      />
                      <span
                        aria-hidden
                        className="anim-cursor pointer-events-none absolute z-30"
                        style={
                          {
                            "--x0": active.cursor.from[0],
                            "--y0": active.cursor.from[1],
                            "--x1": active.cursor.to[0],
                            "--y1": active.cursor.to[1],
                          } as React.CSSProperties
                        }
                      >
                        <MousePointer2
                          className="h-6 w-6 -translate-x-1 -translate-y-1 fill-dark text-white drop-shadow-lg"
                          style={{ animation: "cursor-press 0.4s ease 2.7s 1" }}
                        />
                      </span>
                    </>
                  ) : null}
                </div>

                {/* floating callouts */}
                {active.floaters.map((floater) => {
                  const FloaterIcon = floater.icon;
                  return (
                    <div
                      key={`${active.id}-${floater.title}`}
                      className={cn("anim-pop-in absolute z-30 hidden sm:block", floater.position)}
                      style={{ animationDelay: `${floater.delay}ms` }}
                    >
                      <div className="anim-float-y flex items-center gap-2.5 rounded-2xl border border-border bg-white px-3.5 py-2.5 shadow-lifted-lg">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: active.accent }}
                        >
                          <FloaterIcon className="h-4 w-4" />
                        </span>
                        <span>
                          <span className="block text-[11px] font-extrabold text-dark">{floater.title}</span>
                          <span className="block text-[10px] text-muted">{floater.text.replace("{users}", usersText)}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* description — mobile / tablet */}
            <div key={`${active.id}-text`} className="anim-slide-up mt-6 lg:hidden">
              <p className="text-lg font-bold leading-snug text-dark">{active.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{active.text}</p>
              <ul className="mt-3 space-y-2">
                {active.points.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-sm text-dark">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: active.accent }} />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <Link href="/register" className="group">
            <Button size="lg" className="marketing-shine h-12 px-7 text-base">
              Hepsini ücretsiz deneyin
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
