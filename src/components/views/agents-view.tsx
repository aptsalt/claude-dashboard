"use client";

import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { KanbanColumn } from "./kanban-column";
import type { RegistryAgent, ClaudeEvent } from "@/lib/types";
import { useNow } from "@/lib/use-now";

function getModelBadgeProps(model: string): { className: string; style: React.CSSProperties } {
  if (model.includes("opus")) {
    return {
      className: "",
      style: {
        backgroundColor: "color-mix(in srgb, var(--d-accent) 20%, transparent)",
        color: "var(--d-accent)",
        borderColor: "color-mix(in srgb, var(--d-accent) 30%, transparent)",
      },
    };
  }
  if (model.includes("sonnet")) {
    return {
      className: "",
      style: {
        backgroundColor: "color-mix(in srgb, var(--d-info) 20%, transparent)",
        color: "var(--d-info)",
        borderColor: "color-mix(in srgb, var(--d-info) 30%, transparent)",
      },
    };
  }
  if (model.includes("haiku")) {
    return {
      className: "",
      style: {
        backgroundColor: "color-mix(in srgb, var(--d-success) 20%, transparent)",
        color: "var(--d-success)",
        borderColor: "color-mix(in srgb, var(--d-success) 30%, transparent)",
      },
    };
  }
  return {
    className: "",
    style: {
      backgroundColor: "color-mix(in srgb, var(--d-border) 20%, transparent)",
      color: "var(--d-text-muted)",
      borderColor: "color-mix(in srgb, var(--d-border) 30%, transparent)",
    },
  };
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
}

export function AgentsView({
  active,
  available,
  onToggle,
  loading,
  events,
}: {
  active: RegistryAgent[];
  available: RegistryAgent[];
  onToggle: (agentId: string, action: "activate" | "deactivate") => void;
  loading: string | null;
  events: ClaudeEvent[];
}) {
  const [search, setSearch] = useState("");

  const now = useNow();
  const oneHourAgo = now - 60 * 60 * 1000;
  const fourHoursAgo = now - 4 * 60 * 60 * 1000;

  // Working: recent tool_use events (expanded to 1 hour window)
  const workingEvents = useMemo(
    () =>
      events.filter(
        (e) => e.event === "tool_use" && e.receivedAt > oneHourAgo
      ),
    [events, oneHourAgo]
  );

  // Done: session_end events (expanded to 4 hour window)
  const doneEvents = useMemo(
    () => events.filter((e) => e.event === "session_end" && e.receivedAt > fourHoursAgo),
    [events, fourHoursAgo]
  );

  const filterAgents = (agents: RegistryAgent[]) => {
    if (!search) return agents;
    const q = search.toLowerCase();
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  };

  const filteredActive = filterAgents(active);
  const filteredAvailable = filterAgents(available);
  const filteredWorking = search
    ? workingEvents.filter(
        (e) =>
          e.tool?.toLowerCase().includes(search.toLowerCase()) ||
          e.detail?.toLowerCase().includes(search.toLowerCase())
      )
    : workingEvents;
  const filteredDone = search
    ? doneEvents.filter((e) => e.message?.toLowerCase().includes(search.toLowerCase()))
    : doneEvents;

  return (
    <div className="space-y-4 animate-fadeIn h-full flex flex-col">
      <input
        type="text"
        placeholder="Search agents..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-64 px-3 py-2 text-sm rounded-lg focus:outline-none"
        style={{
          backgroundColor: "var(--d-card)",
          borderWidth: "1px",
          borderStyle: "solid",
          borderColor: "var(--d-border)",
          color: "var(--d-text)",
        }}
      />

      <div className="flex gap-3 flex-1 min-h-0">
        <KanbanColumn
          title="Inactive"
          count={filteredAvailable.length}
          color="bg-[var(--d-border)]/50 text-[var(--d-text-muted)]"
          items={filteredAvailable}
          emptyText="All agents active"
          renderItem={(agent) => (
            <div
              className="p-3 rounded-lg transition-colors group"
              style={{
                backgroundColor: "var(--d-card)",
                borderWidth: "1px",
                borderStyle: "solid",
                borderColor: "var(--d-border)",
              }}
            >
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: "color-mix(in srgb, var(--d-text-muted) 40%, transparent)" }}
                  />
                  <span className="text-sm font-medium" style={{ color: "var(--d-text)" }}>{agent.name}</span>
                </div>
                <button
                  onClick={() => onToggle(agent.id, "activate")}
                  disabled={loading === agent.id}
                  className="shrink-0 px-2.5 py-0.5 text-xs font-medium rounded transition-all"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--d-success) 10%, transparent)",
                    color: "var(--d-success)",
                  }}
                >
                  {loading === agent.id ? "..." : "On"}
                </button>
              </div>
              {(() => {
                const badgeProps = getModelBadgeProps(agent.model);
                return (
                  <Badge variant="outline" className={`text-xs px-1.5 py-0 mb-1 ${badgeProps.className}`} style={badgeProps.style}>
                    {agent.model}
                  </Badge>
                );
              })()}
              <p className="text-xs line-clamp-2" style={{ color: "var(--d-text-muted)" }}>{agent.description}</p>
            </div>
          )}
        />

        <KanbanColumn
          title="Active"
          count={filteredActive.length}
          color="bg-[var(--d-success)]/20 text-[var(--d-success)]"
          items={filteredActive}
          emptyText="No active agents"
          renderItem={(agent) => (
            <div
              className="p-3 rounded-lg transition-colors group"
              style={{
                backgroundColor: "color-mix(in srgb, var(--d-success) 5%, transparent)",
                borderWidth: "1px",
                borderStyle: "solid",
                borderColor: "color-mix(in srgb, var(--d-success) 20%, transparent)",
              }}
            >
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: "var(--d-success)" }}
                  />
                  <span className="text-sm font-medium" style={{ color: "var(--d-text)" }}>{agent.name}</span>
                </div>
                <button
                  onClick={() => onToggle(agent.id, "deactivate")}
                  disabled={loading === agent.id}
                  className="shrink-0 px-2.5 py-0.5 text-xs font-medium rounded opacity-0 group-hover:opacity-100 transition-all"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--d-danger) 10%, transparent)",
                    color: "var(--d-danger)",
                  }}
                >
                  {loading === agent.id ? "..." : "Off"}
                </button>
              </div>
              {(() => {
                const badgeProps = getModelBadgeProps(agent.model);
                return (
                  <Badge variant="outline" className={`text-xs px-1.5 py-0 mb-1 ${badgeProps.className}`} style={badgeProps.style}>
                    {agent.model}
                  </Badge>
                );
              })()}
              <p className="text-xs line-clamp-2" style={{ color: "var(--d-text-muted)" }}>{agent.description}</p>
            </div>
          )}
        />

        <KanbanColumn
          title="Working"
          count={filteredWorking.length}
          color="bg-[var(--d-warning)]/20 text-[var(--d-warning)]"
          items={filteredWorking}
          emptyText="No tools executing"
          renderItem={(event) => {
            const toolName = event.tool || "unknown";
            const detail = event.detail || "";
            const shortPath =
              detail.includes("/") || detail.includes("\\")
                ? ".../" + detail.replace(/\\/g, "/").split("/").slice(-2).join("/")
                : detail.length > 60
                  ? detail.slice(0, 60) + "..."
                  : detail;
            return (
              <div
                className="p-3 rounded-lg transition-colors"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--d-warning) 5%, transparent)",
                  borderWidth: "1px",
                  borderStyle: "solid",
                  borderColor: "color-mix(in srgb, var(--d-warning) 20%, transparent)",
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full animate-pulse shrink-0"
                      style={{ backgroundColor: "var(--d-warning)" }}
                    />
                    <span className="text-sm font-semibold font-mono" style={{ color: "var(--d-warning)" }}>
                      {toolName}
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: "var(--d-text-muted)" }}>{relativeTime(event.receivedAt)}</span>
                </div>
                {shortPath && (
                  <p className="text-xs font-mono truncate mt-0.5" style={{ color: "var(--d-text-muted)" }}>{shortPath}</p>
                )}
              </div>
            );
          }}
        />

        <KanbanColumn
          title="Done"
          count={filteredDone.length}
          color="bg-[var(--d-info)]/20 text-[var(--d-info)]"
          items={filteredDone}
          emptyText="No recent completions"
          renderItem={(event) => {
            const time = new Date(event.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            return (
              <div
                className="p-3 rounded-lg"
                style={{
                  backgroundColor: "var(--d-card)",
                  borderWidth: "1px",
                  borderStyle: "solid",
                  borderColor: "var(--d-border)",
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium" style={{ color: "var(--d-info)" }}>session_end</span>
                  <span className="text-xs" style={{ color: "var(--d-text-muted)" }}>{time}</span>
                </div>
                <p className="text-xs line-clamp-2" style={{ color: "var(--d-text-muted)" }}>{event.message || "Session completed"}</p>
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
