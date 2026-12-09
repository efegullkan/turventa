import { CalendarCheck, Heart, ShieldCheck, Zap } from "lucide-react";
import { DotGridPattern } from "./decorative";

const BENEFITS = [
  { icon: CalendarCheck, text: "Rezervasyon taleplerinizi tek yerden takip edin" },
  { icon: Heart, text: "Beğendiğiniz turları favorilerinize kaydedin" },
  { icon: Zap, text: "Bir sonraki rezervasyonda bilgileriniz hazır olsun" },
  { icon: ShieldCheck, text: "Verileriniz yalnızca bu acenteyle paylaşılır" },
];

interface AuthShellProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/** Shared split-screen frame for the customer sign-in, sign-up and booking
 * lookup pages: an agency-branded benefits panel beside the form. */
export function AuthShell({ icon, title, subtitle, children }: AuthShellProps) {
  return (
    <div data-sharp className="container py-10 sm:py-16">
      <div
        className="anim-slide-up mx-auto grid max-w-5xl overflow-hidden border border-border bg-white shadow-lifted-lg lg:grid-cols-[0.9fr_1.1fr]"
        style={{ borderRadius: "calc(var(--radius-card) + 8px)" }}
      >
        <div
          className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex"
          style={{ background: "linear-gradient(150deg, var(--agency-secondary), var(--agency-primary))" }}
        >
          <DotGridPattern id="auth-dots" className="text-white/[0.08]" />
          <div aria-hidden className="anim-float-y absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Müşteri Hesabı</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight" style={{ fontFamily: "var(--font-heading-active)" }}>
              Seyahatin her adımı tek hesapta
            </h2>
          </div>

          <ul className="relative mt-10 space-y-4">
            {BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <li key={benefit.text} className="anim-slide-up flex items-start gap-3" style={{ animationDelay: `${200 + index * 120}ms` }}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="pt-1.5 text-sm leading-snug text-white/90">{benefit.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="p-7 sm:p-12">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-card"
            style={{ backgroundColor: "var(--agency-primary)" }}
          >
            {icon}
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-dark sm:text-3xl" style={{ fontFamily: "var(--font-heading-active)" }}>
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
