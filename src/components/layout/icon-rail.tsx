"use client";

import {
  Home,
  Bot,
  Server,
  Terminal,
  Users,
  BarChart3,
  Radio,
  Settings,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import type { ViewType } from "@/lib/types";

const navItems: { id: ViewType; icon: typeof Home; label: string }[] = [
  { id: "home", icon: Home, label: "Home" },
  { id: "agents", icon: Bot, label: "Agents" },
  { id: "mcp", icon: Server, label: "MCP" },
  { id: "skills", icon: Terminal, label: "Skills" },
  { id: "teams", icon: Users, label: "Teams" },
  { id: "analytics", icon: BarChart3, label: "Analytics" },
  { id: "live", icon: Radio, label: "Live" },
  { id: "settings", icon: Settings, label: "Settings" },
];

export function IconRail({
  activeView,
  onNavigate,
  expanded,
  onToggle,
}: {
  activeView: ViewType;
  onNavigate: (view: ViewType) => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <nav
      className="shrink-0 border-r flex flex-col py-3 gap-1 transition-all duration-200 overflow-hidden"
      style={{ background: "var(--d-sidebar)", borderColor: "var(--d-border)", width: expanded ? 200 : 60 }}
    >
      <div className={`flex flex-col gap-1 ${expanded ? "px-3" : "items-center"}`}>
        {navItems.map(({ id, icon: Icon, label }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              title={expanded ? undefined : label}
              className={`flex items-center gap-3 rounded-lg transition-colors ${
                expanded ? "px-3 py-2.5" : "w-11 h-11 justify-center"
              }`}
              style={
                isActive
                  ? { background: "var(--d-active-bg)", color: "var(--d-accent)" }
                  : { color: "var(--d-text-muted)" }
              }
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--d-text)";
                  e.currentTarget.style.background = "var(--d-hover-bg)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--d-text-muted)";
                  e.currentTarget.style.background = "transparent";
                }
              }}
            >
              <Icon size={20} className="shrink-0" />
              {expanded && (
                <span className="text-base font-medium whitespace-nowrap">{label}</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-auto flex justify-center pt-2 border-t" style={{ borderColor: "var(--d-border)" }}>
        <button
          onClick={onToggle}
          title={expanded ? "Collapse sidebar" : "Expand sidebar"}
          className={`mt-2 rounded-lg flex items-center justify-center transition-all ${
            expanded ? "w-full mx-3 px-3 py-2 gap-2" : "w-11 h-11"
          }`}
          style={{ color: "var(--d-text-muted)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "var(--d-accent)";
            e.currentTarget.style.background = "var(--d-accent-subtle)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "var(--d-text-muted)";
            e.currentTarget.style.background = "transparent";
          }}
        >
          {expanded ? (
            <>
              <ChevronLeft size={16} className="shrink-0" />
              <span className="text-sm font-medium whitespace-nowrap">Collapse</span>
            </>
          ) : (
            <ChevronRight size={16} />
          )}
        </button>
      </div>
    </nav>
  );
}
