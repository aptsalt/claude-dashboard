"use client";

import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useTheme } from "@/lib/theme";
import type { ToolStat } from "@/lib/types";

const TOOL_COLORS_DARK: Record<string, string> = {
  Bash: "#a78bfa",
  Read: "#22d3ee",
  Glob: "#4ade80",
  Grep: "#fbbf24",
  Edit: "#f43f5e",
  Write: "#f43f5e",
  Task: "#818cf8",
};

const TOOL_COLORS_LIGHT: Record<string, string> = {
  Bash: "#7c3aed",
  Read: "#0891b2",
  Glob: "#16a34a",
  Grep: "#d97706",
  Edit: "#e11d48",
  Write: "#e11d48",
  Task: "#4f46e5",
};

const MCP_COLOR_DARK = "#4ade80";
const MCP_COLOR_LIGHT = "#16a34a";
const DEFAULT_COLOR_DARK = "#8a8983";
const DEFAULT_COLOR_LIGHT = "#73726c";

export function ToolDistributionChart() {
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

  const toolColors = theme === "dark" ? TOOL_COLORS_DARK : TOOL_COLORS_LIGHT;
  const mcpColor = theme === "dark" ? MCP_COLOR_DARK : MCP_COLOR_LIGHT;
  const defaultColor = theme === "dark" ? DEFAULT_COLOR_DARK : DEFAULT_COLOR_LIGHT;

  const getToolColor = (tool: string): string => {
    if (tool.startsWith("mcp__")) return mcpColor;
    return toolColors[tool] || defaultColor;
  };

  const [data, setData] = useState<ToolStat[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/events?view=toolstats");
        if (res.ok) setData(await res.json());
      } catch {
        // silent
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, []);

  const total = data.reduce((sum, d) => sum + d.count, 0);
  const top = data.slice(0, 8);
  const otherCount = data.slice(8).reduce((sum, d) => sum + d.count, 0);
  const chartData = otherCount > 0
    ? [...top, { tool: "Other", count: otherCount, errors: 0 }]
    : top;

  if (chartData.length === 0) {
    return (
      <div className="h-[280px] flex items-center justify-center text-sm" style={{ color: c.muted }}>
        No tool data yet
      </div>
    );
  }

  const shortenTool = (tool: string): string => {
    if (tool.startsWith("mcp__")) {
      const parts = tool.split("__");
      return parts.length >= 3 ? `${parts[1]}.${parts[2]}` : parts[1] || tool;
    }
    return tool;
  };

  return (
    <div className="h-[280px] w-full flex items-center">
      <div className="flex-1 h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="count"
              nameKey="tool"
              cx="50%"
              cy="50%"
              outerRadius={100}
              innerRadius={60}
              paddingAngle={2}
              stroke="none"
            >
              {chartData.map((entry, i) => (
                <Cell key={i} fill={getToolColor(entry.tool)} opacity={0.85} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: c.tooltipBg,
                border: `1px solid ${c.tooltipBorder}`,
                borderRadius: "10px",
                backdropFilter: "blur(8px)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
              }}
              labelStyle={{ color: c.muted, fontSize: 12 }}
              itemStyle={{ color: c.tooltipText, fontSize: 13 }}
              formatter={(value: number | undefined, name: string | undefined) => [`${value ?? 0} calls`, name ?? ""]}
            />
            {/* Center text */}
            <text
              x="50%"
              y="48%"
              textAnchor="middle"
              dominantBaseline="middle"
              fill={c.text}
              fontSize={22}
              fontWeight={700}
            >
              {total}
            </text>
            <text
              x="50%"
              y="58%"
              textAnchor="middle"
              dominantBaseline="middle"
              fill={c.muted}
              fontSize={12}
            >
              total
            </text>
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Legend */}
      <div className="w-36 flex flex-col gap-1.5 pr-2">
        {chartData.map((entry) => {
          const pct = total > 0 ? ((entry.count / total) * 100).toFixed(1) : "0";
          return (
            <div key={entry.tool} className="flex items-center gap-2 text-xs">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: getToolColor(entry.tool) }}
              />
              <span style={{ color: c.muted }} className="truncate flex-1">{shortenTool(entry.tool)}</span>
              <span style={{ color: c.axis }} className="tabular-nums">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
