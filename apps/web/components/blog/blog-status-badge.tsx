import { Badge } from "@/components/ui/badge";
import type { BlogPostStatus } from "@turventa/shared";

const statusMap: Record<BlogPostStatus, { label: string; variant: "success" | "neutral" | "warning" | "outline" }> = {
  draft: { label: "Taslak", variant: "neutral" },
  scheduled: { label: "Planlandı", variant: "warning" },
  published: { label: "Yayımlandı", variant: "success" },
  archived: { label: "Arşivlendi", variant: "outline" },
};

export function BlogStatusBadge({ status }: { status: BlogPostStatus }) {
  const config = statusMap[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
