import { cn } from "@/lib/utils";
import { limitShort, meterTone, usagePercent, type MeterTone } from "@/lib/billing";

const BAR: Record<MeterTone, string> = {
  ok: "bg-brand",
  warn: "bg-amber-500",
  full: "bg-rose-500",
};

interface UsageMeterProps {
  label: string;
  used: number;
  limit: number | null;
  /** How to print the numbers (default: as they are); bytes use formatBytes. */
  formatValue?: (value: number) => string;
  /** Smaller, label-and-bar-only version for the sidebar. */
  compact?: boolean;
  className?: string;
}

export function UsageMeter({ label, used, limit, formatValue, compact = false, className }: UsageMeterProps) {
  const show = formatValue ?? String;
  const percent = usagePercent(used, limit);
  const tone = meterTone(percent);

  return (
    <div className={className}>
      <div className={cn("flex items-baseline justify-between gap-2", compact ? "text-[11px]" : "text-sm")}>
        <span className={cn("font-medium", compact ? "text-muted" : "text-dark")}>{label}</span>
        <span className={cn("tabular-nums", tone === "full" ? "font-semibold text-rose-600" : tone === "warn" ? "font-semibold text-amber-600" : "text-muted")}>
          {show(used)} / {limit === null ? limitShort(limit) : show(limit)}
        </span>
      </div>
      <div
        className={cn("overflow-hidden rounded-full bg-surface", compact ? "mt-1 h-1.5" : "mt-1.5 h-2")}
        role="progressbar"
        aria-label={label}
        aria-valuenow={used}
        aria-valuemax={limit ?? undefined}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-500", limit === null ? "bg-emerald-400/70" : BAR[tone])}
          style={{ width: limit === null ? "100%" : `${Math.max(percent ?? 0, used > 0 ? 4 : 0)}%` }}
        />
      </div>
    </div>
  );
}
