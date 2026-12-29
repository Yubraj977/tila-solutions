"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type RevenuePoint = { month: string; amount: number };

export function RevenueChart({ data, currency }: { data: RevenuePoint[]; currency: string }) {
  const fmt = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  return (
    <div role="img" aria-label={`Revenue by month: ${data.map((d) => `${d.month} ${fmt(d.amount)}`).join(", ")}`} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-rule)" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} stroke="var(--color-muted)" fontSize={13} />
          <YAxis tickLine={false} axisLine={false} stroke="var(--color-muted)" fontSize={13} width={48} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--color-paper-2)" }}
            formatter={(v) => [fmt(Number(v)), "Revenue"]}
            contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-card-edge)", borderRadius: 0 }}
          />
          <Bar dataKey="amount" fill="var(--color-accent)" radius={[2, 2, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
