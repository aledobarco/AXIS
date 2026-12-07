"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const brl0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

const tooltipStyle = {
  background: "#1f1f23",
  border: "1px solid #34343a",
  borderRadius: 8,
  color: "#f4f1ea",
  fontSize: 12,
};

export function NetWorthChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <div className="h-[140px] w-full sensitive" aria-label="Evolução do patrimônio líquido" role="img">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c9b37e" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#c9b37e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fill: "#8a877f", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v) => [brl0.format(Number(v)), "Patrimônio"]}
            labelStyle={{ color: "#a3a09a" }}
          />
          <Area type="monotone" dataKey="value" stroke="#c9b37e" strokeWidth={1.5} fill="url(#nw)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CashflowChart({ data }: { data: { label: string; income: number; expense: number }[] }) {
  return (
    <div className="h-[200px] w-full sensitive" role="img" aria-label="Receitas e despesas dos últimos 12 meses">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barGap={3}>
          <CartesianGrid vertical={false} stroke="#26262b" />
          <XAxis dataKey="label" tick={{ fill: "#8a877f", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fill: "#8a877f", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(v) => compact.format(Number(v))}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            contentStyle={tooltipStyle}
            formatter={(v, name) => [brl0.format(Number(v)), name === "income" ? "Receitas" : "Despesas"]}
            labelStyle={{ color: "#a3a09a" }}
          />
          <Bar dataKey="income" fill="#c9b37e" radius={[2, 2, 0, 0]} maxBarSize={12} />
          <Bar dataKey="expense" fill="#8a877f" radius={[2, 2, 0, 0]} maxBarSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
