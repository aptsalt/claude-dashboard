"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Cell,
} from "recharts";
import { useTheme } from "@/lib/theme";
import { familyTotals } from "@/lib/pricing";

interface DailyModelTokens {
  date: string;
  tokensByModel: Record<string, number>;
}

export function ModelUsageChart({ data }: { data: DailyModelTokens[] }) {
  const { theme } = useTheme();

  const c = theme === "dark" ? {
    grid: "rgba(255,255,255,0.06)", axis: "#5c5b57", text: "#faf9f5",
    tooltipBg: "rgba(20,20,19,0.95)", tooltipBorder: "rgba(255,255,255,0.1)",
    tooltipText: "#cccbc6", accent: "#e8845c", violet: "#a78bfa",
    cyan: "#22d3ee", success: "#4ade80", warning: "#fbbf24",
    muted: "#8a8983", cardBg: "#262625",
  } : {
    grid: "rgba(31,30,29,0.08)", axis: "#a3a29c", text: "#141413",
    tooltipBg: "rgba(20,20,19,0.92)", tooltipBorder: "rgba(31,30,29,0.15)",
    tooltipText: "#cccbc6", accent: "#d4714b", violet: "#7c3aed",
    cyan: "#0891b2", success: "#16a34a", warning: "#d97706",
    muted: "#73726c", cardBg: "#ffffff",
  };

  const chartData = data.map((d) => ({
    date: d.date.slice(5),
    opus: familyTotals(d.tokensByModel, "opus").tokens / 1000,
    sonnet: familyTotals(d.tokensByModel, "sonnet").tokens / 1000,
  }));

  const maxVal = Math.max(...chartData.map((d) => Math.max(d.opus, d.sonnet)), 1);

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }} barGap={2}>
          <defs>
            <linearGradient id="gradOpus" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.violet} />
              <stop offset="100%" stopColor={theme === "dark" ? "#7c3aed" : "#6d28d9"} />
            </linearGradient>
            <linearGradient id="gradSonnet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.cyan} />
              <stop offset="100%" stopColor={theme === "dark" ? "#0891b2" : "#0e7490"} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} strokeOpacity={1} vertical={false} />
          <XAxis
            dataKey="date"
            stroke={c.axis}
            fontSize={11}
            tickLine={false}
            axisLine={{ stroke: c.axis }}
          />
          <YAxis
            stroke={c.axis}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v) => `${v}K`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: c.tooltipBg,
              border: `1px solid ${c.tooltipBorder}`,
              borderRadius: "10px",
              backdropFilter: "blur(8px)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
            }}
            labelStyle={{ color: c.muted, fontSize: 12, marginBottom: 4 }}
            itemStyle={{ color: c.tooltipText, fontSize: 13 }}
            formatter={(value, name) => [`${Number(value ?? 0).toFixed(0)}K tokens`, name ?? ""]}
            cursor={{ fill: `${c.violet}08` }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: c.muted }}
            iconType="circle"
            iconSize={8}
          />
          <Bar dataKey="opus" name="Opus" radius={[4, 4, 0, 0]} maxBarSize={32}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill="url(#gradOpus)"
                opacity={0.5 + (entry.opus / maxVal) * 0.5}
              />
            ))}
          </Bar>
          <Bar dataKey="sonnet" name="Sonnet" radius={[4, 4, 0, 0]} maxBarSize={32}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill="url(#gradSonnet)"
                opacity={0.5 + (entry.sonnet / maxVal) * 0.5}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
