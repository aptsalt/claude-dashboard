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
} from "recharts";
import { useTheme } from "@/lib/theme";
import type { DailyCost } from "@/lib/types";

// Cost per 1M tokens (output pricing as rough estimate)
const OPUS_COST_PER_TOKEN = 75 / 1_000_000;
const SONNET_COST_PER_TOKEN = 15 / 1_000_000;

export function CostBreakdownChart({
  dailyModelTokens,
}: {
  dailyModelTokens: { date: string; tokensByModel: Record<string, number> }[];
}) {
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

  const chartData: DailyCost[] = dailyModelTokens.map((d) => {
    const opusTokens = d.tokensByModel["claude-opus-4-6"] || 0;
    const sonnetTokens = d.tokensByModel["claude-sonnet-4-20250514"] || 0;
    const opus = opusTokens * OPUS_COST_PER_TOKEN;
    const sonnet = sonnetTokens * SONNET_COST_PER_TOKEN;
    return {
      date: d.date.slice(5),
      opus: Math.round(opus * 100) / 100,
      sonnet: Math.round(sonnet * 100) / 100,
      total: Math.round((opus + sonnet) * 100) / 100,
    };
  });

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="costOpus" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.violet} />
              <stop offset="100%" stopColor={theme === "dark" ? "#7c3aed" : "#6d28d9"} />
            </linearGradient>
            <linearGradient id="costSonnet" x1="0" y1="0" x2="0" y2="1">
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
            tickFormatter={(v) => `$${v}`}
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
            formatter={(value: number | undefined, name: string | undefined) => [`$${(value ?? 0).toFixed(2)}`, name ?? ""]}
            cursor={{ fill: `${c.violet}08` }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: c.muted }}
            iconType="circle"
            iconSize={8}
          />
          <Bar
            dataKey="opus"
            name="Opus"
            stackId="cost"
            fill="url(#costOpus)"
            radius={[0, 0, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="sonnet"
            name="Sonnet"
            stackId="cost"
            fill="url(#costSonnet)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
