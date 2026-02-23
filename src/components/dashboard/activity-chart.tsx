"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { useTheme } from "@/lib/theme";

interface ActivityData {
  date: string;
  messageCount: number;
  sessionCount: number;
  toolCallCount: number;
}

export function ActivityChart({ data }: { data: ActivityData[] }) {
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
    messages: d.messageCount,
    sessions: d.sessionCount,
    tools: d.toolCallCount,
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradMessages" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.violet} stopOpacity={0.35} />
              <stop offset="50%" stopColor={c.violet} stopOpacity={0.08} />
              <stop offset="100%" stopColor={c.violet} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradTools" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.cyan} stopOpacity={0.3} />
              <stop offset="50%" stopColor={c.cyan} stopOpacity={0.06} />
              <stop offset="100%" stopColor={c.cyan} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradSessions" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.success} stopOpacity={0.25} />
              <stop offset="50%" stopColor={c.success} stopOpacity={0.05} />
              <stop offset="100%" stopColor={c.success} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={c.grid} strokeOpacity={1} />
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
            width={40}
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
            itemStyle={{ color: c.tooltipText, fontSize: 13, padding: "1px 0" }}
            cursor={{ stroke: c.violet, strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: c.muted }}
            iconType="circle"
            iconSize={8}
          />
          <Area
            type="monotone"
            dataKey="messages"
            stroke={c.violet}
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#gradMessages)"
            name="Messages"
            dot={false}
            activeDot={{ r: 4, stroke: c.violet, strokeWidth: 2, fill: c.cardBg }}
          />
          <Area
            type="monotone"
            dataKey="tools"
            stroke={c.cyan}
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#gradTools)"
            name="Tool Calls"
            dot={false}
            activeDot={{ r: 4, stroke: c.cyan, strokeWidth: 2, fill: c.cardBg }}
          />
          <Area
            type="monotone"
            dataKey="sessions"
            stroke={c.success}
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#gradSessions)"
            name="Sessions"
            dot={false}
            activeDot={{ r: 3, stroke: c.success, strokeWidth: 2, fill: c.cardBg }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
