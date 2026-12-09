import type { SubscriptionStatus } from "@turventa/shared";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SUBSCRIPTION_STATUS_LABELS_TR } from "@/components/admin/audit-labels";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days until `iso` (rounded up, never negative); null without a date. */
export function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS));
}

export function SubscriptionBadge({ status }: { status: SubscriptionStatus | null }) {
  if (!status) return <Badge variant="neutral">Abonelik yok</Badge>;
  const variant = status === "active" ? "success" : status === "expired" ? "danger" : status === "cancelled" ? "neutral" : "warning";
  return <Badge variant={variant}>{SUBSCRIPTION_STATUS_LABELS_TR[status] ?? status}</Badge>;
}

/** "12 gün" in green/amber/red by how close the end is; "Süresi doldu" once lapsed. */
export function TimeLeft({ status, endsAt }: { status: SubscriptionStatus | null; endsAt: string | null }) {
  if (!status) return <span className="text-muted">—</span>;
  if (status === "expired" || status === "cancelled") return <span className="text-sm font-medium text-rose-600">Süresi doldu</span>;
  const days = daysLeft(endsAt);
  if (days === null) return <span className="text-muted">—</span>;
  return (
    <span className={cn("text-sm font-semibold tabular-nums", days <= 7 ? "text-rose-600" : days <= 14 ? "text-amber-600" : "text-dark")}>
      {days} gün
    </span>
  );
}
