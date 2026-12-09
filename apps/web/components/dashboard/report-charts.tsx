"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { STATUS_LABELS_TR } from "@/lib/booking-transitions";
import { formatCurrency } from "@/lib/utils";
import type { BookingStatus } from "@turventa/shared";

function formatCompact(value: number): string {
  return new Intl.NumberFormat("tr-TR", { notation: "compact", compactDisplay: "short" }).format(value);
}

function formatBucketLabel(bucket: string): string {
  // "YYYY-MM-DD" -> "DD.MM" ; "YYYY-MM" -> "MM.YYYY"
  const parts = bucket.split("-");
  if (parts.length === 3) return `${parts[2]}.${parts[1]}`;
  if (parts.length === 2) return `${parts[1]}.${parts[0]}`;
  return bucket;
}

export interface TimeSeriesPoint {
  bucket: string;
  bookingCount: number;
  salesAmount: number;
  passengerCount: number;
}

export function SalesTimeSeriesChart({ points, currency }: { points: TimeSeriesPoint[]; currency: string }) {
  const data = points.map((p) => ({ ...p, label: formatBucketLabel(p.bucket) }));
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="reportSalesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F6BFF" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#4F6BFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#E4E7EC" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#475467", fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "#475467", fontSize: 12 }} tickFormatter={formatCompact} width={48} />
          <Tooltip
            formatter={(value: number) => [formatCurrency(value, currency), "Satış"]}
            labelFormatter={(label) => label}
            contentStyle={{ borderRadius: 10, borderColor: "#E4E7EC", fontSize: 13 }}
          />
          <Area type="monotone" dataKey="salesAmount" stroke="#4F6BFF" strokeWidth={2} fill="url(#reportSalesFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BookingCountChart({ points }: { points: TimeSeriesPoint[] }) {
  const data = points.map((p) => ({ ...p, label: formatBucketLabel(p.bucket) }));
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E4E7EC" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#475467", fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "#475467", fontSize: 12 }} width={32} allowDecimals={false} />
          <Tooltip
            formatter={(value: number) => [value, "Rezervasyon"]}
            contentStyle={{ borderRadius: 10, borderColor: "#E4E7EC", fontSize: 13 }}
          />
          <Bar dataKey="bookingCount" fill="#4F6BFF" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const STATUS_COLORS: Record<BookingStatus, string> = {
  pending: "#F79009",
  confirmed: "#12B76A",
  completed: "#4F6BFF",
  cancelled: "#98A2B3",
  rejected: "#F04438",
};

export function StatusDistributionChart({ distribution }: { distribution: Record<BookingStatus, number> }) {
  const data = (Object.keys(distribution) as BookingStatus[])
    .map((status) => ({ status, label: STATUS_LABELS_TR[status], value: distribution[status] }))
    .filter((d) => d.value > 0);

  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-muted">Bu dönemde veri yok.</p>;
  }

  return (
    <div className="flex items-center gap-4">
      <div className="h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius={45} outerRadius={75} paddingAngle={2}>
              {data.map((entry) => (
                <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#E4E7EC", fontSize: 13 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1.5 text-sm">
        {data.map((entry) => (
          <li key={entry.status} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: STATUS_COLORS[entry.status] }} />
            <span className="text-dark">{entry.label}</span>
            <span className="text-muted">{entry.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
