import { Badge } from "@/components/ui/badge";
import type { TourStatus } from "@turventa/shared";

const statusMap: Record<TourStatus, { label: string; variant: "success" | "neutral" | "warning" }> = {
  published: { label: "Yayında", variant: "success" },
  draft: { label: "Taslak", variant: "warning" },
  inactive: { label: "Pasif", variant: "neutral" },
};

export function TourStatusBadge({ status }: { status: TourStatus }) {
  const config = statusMap[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
