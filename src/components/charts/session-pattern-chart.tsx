"use client";

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { useTheme } from "@/lib/theme";

interface DailyActivity {
  date: string;
  messageCount: number;
  sessionCount: number;
  toolCallCount: number;
}

export function SessionPatternChart({ data }: { data: DailyActivity[] }) {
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
    sessions: d.sessionCount,
    avgMsgs: d.sessionCount > 0
      ? Math.round((d.messageCount / d.sessionCount) * 10) / 10
      : 0,
  }));

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradSessionBars" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.success} stopOpacity={0.8} />
              <stop offset="100%" stopColor={theme === "dark" ? "#16a34a" : "#15803d"} stopOpacity={0.4} />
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
            yAxisId="left"
            stroke={c.axis}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={36}
            label={{ value: "Sessions", angle: -90, position: "insideLeft", fill: c.muted, fontSize: 11 }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            stroke={c.axis}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={36}
            label={{ value: "Avg Msgs", angle: 90, position: "insideRight", fill: c.muted, fontSize: 11 }}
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
            cursor={{ fill: `${c.success}08` }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: c.muted }}
            iconType="circle"
            iconSize={8}
          />
          <Bar
            yAxisId="left"
            dataKey="sessions"
            name="Sessions"
            fill="url(#gradSessionBars)"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="avgMsgs"
            name="Avg Msgs/Session"
            stroke={c.violet}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, stroke: c.violet, strokeWidth: 2, fill: c.cardBg }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
