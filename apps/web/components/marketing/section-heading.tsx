import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

interface SectionHeadingProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}

/** One consistent heading block for every landing-page section. */
export function SectionHeading({ eyebrow, title, subtitle, align = "center", className }: SectionHeadingProps) {
  return (
    <Reveal className={cn(align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl", className)}>
      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand">
        <span className="h-px w-6 bg-brand/50" />
        {eyebrow}
        {align === "center" ? <span className="h-px w-6 bg-brand/50" /> : null}
      </span>
      <h2 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-tight text-dark sm:text-[2.6rem]">{title}</h2>
      {subtitle ? <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{subtitle}</p> : null}
    </Reveal>
  );
}
