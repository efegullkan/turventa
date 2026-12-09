import { TRIAL_DAYS } from "@turventa/shared";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CalendarCheck, Globe, LayoutDashboard, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DASHBOARD_DEMO_PATH, DEMO_SITE_PATH } from "@/lib/marketing-config";
import { HeroStage } from "./hero-stage";

const trustPoints = ["Kredi kartı gerekmez", "Dakikalar içinde kurulum", "Taahhüt yok"];

const pillars = [
  { icon: Globe, title: "Markalı web siteniz", text: "Logonuz ve renklerinizle hazır satış sitesi" },
  { icon: CalendarCheck, title: "Online rezervasyon", text: "Talepler kontenjan kilitleyerek panelinize düşer" },
  { icon: LayoutDashboard, title: "Tek yönetim paneli", text: "Tur, müşteri, kampanya ve rapor bir arada" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white">
      {/* background: soft brand wash + faint grid */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(60%_50%_at_75%_0%,rgba(79,107,255,0.14),transparent_70%),radial-gradient(40%_40%_at_0%_30%,rgba(139,155,255,0.12),transparent_70%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.5] [background-image:linear-gradient(to_right,rgba(16,24,40,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,24,40,0.045)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)]"
      />

      <div className="container relative grid grid-cols-1 items-center gap-12 pb-16 pt-12 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
        <div>
          <span className="anim-slide-up inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3.5 py-1.5 text-xs font-semibold text-brand">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            Seyahat acenteleri için satış platformu
          </span>

          <h1
            className="anim-slide-up mt-6 text-[2.5rem] font-extrabold leading-[1.05] tracking-tight text-dark sm:text-5xl lg:text-[3.6rem]"
            style={{ animationDelay: "80ms" }}
          >
            Turlarınızı yayınlayın,
            <span className="block bg-gradient-to-r from-brand via-[#6C7DFF] to-navy bg-clip-text text-transparent">
              rezervasyonlar size gelsin.
            </span>
          </h1>

          <p
            className="anim-slide-up mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            Turventa; kendi markanızla web siteniz, online rezervasyon talepleri, müşteri takibi, kampanyalar ve
            raporları tek panelde toplar. Kayıt olun, ilk turunuzu ekleyin, satışa başlayın.
          </p>

          <div className="anim-slide-up mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
            <Link href="/register" className="group">
              <Button
                size="lg"
                className="marketing-shine h-12 px-7 text-base shadow-[0_14px_32px_-10px_rgba(79,107,255,0.7)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
              >
                {TRIAL_DAYS} Gün Ücretsiz Dene
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link
              href={DEMO_SITE_PATH}
              target="_blank"
              className="group inline-flex h-12 items-center gap-2 rounded-md border border-border bg-white px-5 text-base font-medium text-dark shadow-subtle transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card"
            >
              <PlayCircle className="h-5 w-5 text-brand" />
              Örnek Acente Sitesini Gez
            </Link>
            <Link
              href={DASHBOARD_DEMO_PATH}
              target="_blank"
              className="group inline-flex h-12 items-center gap-2 rounded-md bg-navy px-5 text-base font-medium text-white shadow-subtle transition-all hover:-translate-y-0.5 hover:bg-navy/90 hover:shadow-card"
            >
              <LayoutDashboard className="h-5 w-5 text-amber-300" />
              Yönetim Panelini Dene
            </Link>
          </div>

          <div
            className="anim-slide-up mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5"
            style={{ animationDelay: "320ms" }}
          >
            {trustPoints.map((point) => (
              <span key={point} className="inline-flex items-center gap-1.5 text-sm text-muted">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                {point}
              </span>
            ))}
          </div>

          <div
            className="anim-slide-up mt-10 grid grid-cols-1 gap-3 border-t border-border pt-8 sm:grid-cols-3"
            style={{ animationDelay: "400ms" }}
          >
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex items-start gap-3 sm:block">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-white sm:mb-3">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-dark">{pillar.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{pillar.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="anim-slide-up" style={{ animationDelay: "200ms" }}>
          <HeroStage />
        </div>
      </div>
    </section>
  );
}
