"use client";

import { useTheme } from "@/lib/theme";

export function HourHeatmap({ hourCounts }: { hourCounts: Record<string, number> }) {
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

  const violetHigh = theme === "dark" ? "#a78bfa" : "#8b5cf6";
  const violetMid = theme === "dark" ? "#8b5cf6" : "#7c3aed";
  const violetLow = theme === "dark" ? "#6d28d9" : "#6d28d9";
  const violetFaint = theme === "dark" ? "#4c1d95" : "#ddd6fe";
  const violetBase = theme === "dark" ? "#3b0764" : "#ede9fe";
  const emptyBg = c.cardBg;
  const glowColor = theme === "dark" ? "rgba(139,92,246," : "rgba(124,58,237,";

  const maxCount = Math.max(...Object.values(hourCounts), 1);

  const hours = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    count: hourCounts[String(i)] || 0,
  }));

  return (
    <div
      style={{
        backgroundColor: theme === "dark" ? "rgba(58,61,82,0.6)" : "rgba(243,242,240,0.8)",
        border: `1px solid ${theme === "dark" ? "rgba(74,77,98,0.4)" : "rgba(31,30,29,0.1)"}`,
      }}
      className="rounded-xl p-4"
    >
      <h3 style={{ color: c.text }} className="text-base font-medium mb-4">Activity by Hour</h3>
      <div className="flex gap-[3px] items-end h-28">
        {hours.map(({ hour, count }) => {
          const intensity = count / maxCount;
          const height = Math.max(6, intensity * 96);
          const isActive = intensity > 0;

          const bg = intensity > 0.8
            ? `linear-gradient(to top, ${violetMid}, ${violetHigh})`
            : intensity > 0.5
              ? `linear-gradient(to top, ${violetLow}, ${violetMid})`
              : intensity > 0.2
                ? `linear-gradient(to top, ${violetFaint}, ${violetLow})`
                : intensity > 0
                  ? `linear-gradient(to top, ${violetBase}, ${violetFaint})`
                  : "none";

          return (
            <div key={hour} className="flex-1 flex flex-col items-center gap-1.5 group">
              <div
                className="w-full rounded-sm transition-all duration-200 group-hover:brightness-125 relative"
                style={{
                  height: `${height}px`,
                  background: bg,
                  backgroundColor: isActive ? undefined : emptyBg,
                }}
                title={`${hour}:00 — ${count} sessions`}
              >
                {intensity > 0.6 && (
                  <div
                    className="absolute inset-0 rounded-sm"
                    style={{
                      boxShadow: `0 0 ${8 + intensity * 8}px ${glowColor}${intensity * 0.3})`,
                    }}
                  />
                )}
              </div>
              {hour % 4 === 0 && (
                <span style={{ color: c.muted }} className="text-xs tabular-nums">{String(hour).padStart(2, "0")}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between mt-3 px-1">
        <span style={{ color: c.muted }} className="text-xs">Less</span>
        <div className="flex gap-0.5">
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((v) => (
            <div
              key={v}
              className="w-3 h-2 rounded-[2px]"
              style={{
                background: v > 0.7
                  ? `linear-gradient(to top, ${violetMid}, ${violetHigh})`
                  : v > 0.4
                    ? violetLow
                    : violetFaint,
              }}
            />
          ))}
        </div>
        <span style={{ color: c.muted }} className="text-xs">More</span>
      </div>
    </div>
  );
}
