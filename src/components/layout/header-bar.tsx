"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/theme";
import type { ViewType } from "@/lib/types";

const viewLabels: Record<ViewType, string> = {
  home: "Overview",
  agents: "Agent Roster",
  mcp: "MCP Servers",
  skills: "Skills & Commands",
  teams: "Team Templates",
  analytics: "Analytics",
  live: "Live Feed",
  settings: "Settings",
};

export function HeaderBar({
  activeView,
  lastRefresh,
  onRefresh,
}: {
  activeView: ViewType;
  lastRefresh: string;
  onRefresh: () => void;
}) {
  const { theme, toggle } = useTheme();

  return (
    <header
      className="shrink-0 backdrop-blur-md"
      style={{
        background: "var(--d-sidebar)",
        borderBottom: "1px solid var(--d-border)",
      }}
    >
      <div className="flex items-center justify-between px-6 py-4">
        {/* Left: title */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--d-success)" }} />
            <div className="absolute inset-0 w-2.5 h-2.5 rounded-full animate-ping opacity-30" style={{ background: "var(--d-success)" }} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: "var(--d-text)" }}>Mission Control</h1>
            <p className="text-sm" style={{ color: "var(--d-text-muted)" }}>Claude Code Ecosystem &middot; Live</p>
          </div>
        </div>

        {/* Center: current view */}
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--d-accent)", opacity: 0.6 }} />
          <span className="text-lg font-medium" style={{ color: "var(--d-text-secondary)" }}>{viewLabels[activeView]}</span>
        </div>

        {/* Right: theme toggle + refresh */}
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums" style={{ color: "var(--d-text-muted)" }}>{lastRefresh}</span>
          <button
            onClick={toggle}
            title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            className="p-2 rounded-lg transition-colors"
            style={{
              color: "var(--d-text-muted)",
              border: "1px solid var(--d-border)",
            }}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            onClick={onRefresh}
            className="text-sm px-4 py-1.5 rounded-lg transition-all"
            style={{
              color: "var(--d-accent)",
              border: "1px solid var(--d-border)",
            }}
          >
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}
