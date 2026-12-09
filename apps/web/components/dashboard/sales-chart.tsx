"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SalesPoint } from "@/lib/types";

function formatCompact(value: number): string {
  return new Intl.NumberFormat("tr-TR", { notation: "compact", compactDisplay: "short" }).format(value);
}

export function SalesChart({ data }: { data: SalesPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F6BFF" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#4F6BFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#E4E7EC" />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#475467", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#475467", fontSize: 12 }}
            tickFormatter={formatCompact}
            width={48}
          />
          <Tooltip
            formatter={(value: number) => [new Intl.NumberFormat("tr-TR").format(value) + " ₺", "Satış"]}
            contentStyle={{
              borderRadius: 10,
              borderColor: "#E4E7EC",
              fontSize: 13,
            }}
          />
          <Area
            type="monotone"
            dataKey="sales"
            stroke="#4F6BFF"
            strokeWidth={2}
            fill="url(#salesFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
