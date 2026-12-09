import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "./card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: "up" | "down";
  description?: string;
  href?: string;
  className?: string;
}

export function StatCard({ label, value, delta, trend = "up", description, href, className }: StatCardProps) {
  const content = (
    <CardContent className="p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-dark">{value}</p>
      {description ? <p className="mt-1 text-xs text-muted">{description}</p> : null}
      {delta ? (
        <div
          className={cn(
            "mt-3 inline-flex items-center gap-1 text-xs font-medium",
            trend === "up" ? "text-emerald-600" : "text-rose-600"
          )}
        >
          {trend === "up" ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          {delta}
          <span className="font-normal text-muted">geçen aya göre</span>
        </div>
      ) : null}
    </CardContent>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        <Card className={cn("transition-shadow hover:shadow-card", className)}>{content}</Card>
      </Link>
    );
  }

  return <Card className={cn(className)}>{content}</Card>;
}
