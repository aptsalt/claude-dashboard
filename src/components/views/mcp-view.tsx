"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { KanbanColumn } from "./kanban-column";
import type { McpServer, ClaudeEvent } from "@/lib/types";
import { useNow } from "@/lib/use-now";

interface McpEntry {
  name: string;
  server: McpServer;
}

interface McpWorkingEvent {
  serverName: string;
  tool: string;
  detail: string;
  time: number;
}

interface McpDoneEvent {
  serverName: string;
  tool: string;
  detail: string;
  time: number;
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
}

export function McpView({
  active,
  disabled,
  onToggle,
  loading,
  events,
}: {
  active: Record<string, McpServer>;
  disabled: Record<string, McpServer>;
  onToggle: (name: string, enabled: boolean) => void;
  loading: string | null;
  events: ClaudeEvent[];
}) {
  const activeEntries: McpEntry[] = Object.entries(active).map(([name, server]) => ({ name, server }));
  const disabledEntries: McpEntry[] = Object.entries(disabled).map(([name, server]) => ({ name, server }));

  const now = useNow();
  const oneHourAgo = now - 60 * 60 * 1000;
  const fourHoursAgo = now - 4 * 60 * 60 * 1000;

  // Working: recent mcp tool_use events (1 hour window)
  const workingEvents = useMemo<McpWorkingEvent[]>(() => {
    return events
      .filter((e) => e.event === "tool_use" && e.tool?.startsWith("mcp__") && e.receivedAt > oneHourAgo)
      .map((e) => {
        const parts = e.tool!.split("__");
        return {
          serverName: parts[1] || "unknown",
          tool: e.tool!,
          detail: e.detail || "",
          time: e.receivedAt,
        };
      });
  }, [events, oneHourAgo]);

  // Done: completed mcp tool events (4 hour window)
  const doneEvents = useMemo<McpDoneEvent[]>(() => {
    return events
      .filter((e) => e.event === "tool_complete" && e.tool?.startsWith("mcp__") && e.receivedAt > fourHoursAgo)
      .map((e) => {
        const parts = e.tool!.split("__");
        return {
          serverName: parts[1] || "unknown",
          tool: e.tool!,
          detail: e.detail || "",
          time: e.receivedAt,
        };
      });
  }, [events, fourHoursAgo]);

  return (
    <div className="space-y-4 animate-fadeIn h-full flex flex-col">
      <div className="flex gap-3 flex-1 min-h-0">
        <KanbanColumn
          title="Inactive"
          count={disabledEntries.length}
          color="bg-[--d-border]/50 text-[--d-text-muted]"
          items={disabledEntries}
          emptyText="No disabled servers"
          renderItem={(entry) => (
            <div
              className="p-3 rounded-lg opacity-60 hover:opacity-80 transition-colors"
              style={{ background: 'var(--d-card)', border: '1px solid var(--d-border)' }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: 'color-mix(in srgb, var(--d-text-muted) 40%, transparent)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--d-text)' }}>{entry.name}</span>
                </div>
                <button
                  onClick={() => onToggle(entry.name, true)}
                  disabled={loading === entry.name}
                  className="shrink-0 w-9 h-5 rounded-full transition-colors relative"
                  style={{
                    background: loading === entry.name ? 'var(--d-border)' : 'color-mix(in srgb, var(--d-border) 80%, white)',
                    cursor: loading === entry.name ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white" />
                </button>
              </div>
              <Badge variant="outline" className="text-xs mb-1" style={{ borderColor: 'var(--d-border)', color: 'var(--d-text-muted)' }}>
                {entry.server.type}
              </Badge>
              <p className="text-xs truncate" style={{ color: 'var(--d-text-muted)' }}>
                {entry.server.type === "http" ? entry.server.url : entry.server.command}
              </p>
            </div>
          )}
        />

        <KanbanColumn
          title="Active"
          count={activeEntries.length}
          color="bg-[--d-success]/20 text-[--d-success]"
          items={activeEntries}
          emptyText="No active servers"
          renderItem={(entry) => (
            <div
              className="p-3 rounded-lg transition-colors"
              style={{
                background: 'color-mix(in srgb, var(--d-success) 5%, transparent)',
                border: '1px solid color-mix(in srgb, var(--d-success) 20%, transparent)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-success) 40%, transparent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-success) 20%, transparent)'; }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: 'var(--d-success)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--d-text)' }}>{entry.name}</span>
                </div>
                <button
                  onClick={() => onToggle(entry.name, false)}
                  disabled={loading === entry.name}
                  className="shrink-0 w-9 h-5 rounded-full transition-colors relative"
                  style={{
                    background: loading === entry.name ? 'var(--d-border)' : 'var(--d-success)',
                    cursor: loading === entry.name ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span className="absolute top-0.5 left-[18px] w-4 h-4 rounded-full bg-white" />
                </button>
              </div>
              <Badge variant="outline" className="text-xs mb-1" style={{ borderColor: 'var(--d-border)', color: 'var(--d-text-muted)' }}>
                {entry.server.type}
              </Badge>
              <p className="text-xs truncate" style={{ color: 'var(--d-text-muted)' }}>
                {entry.server.type === "http" ? entry.server.url : entry.server.command}
              </p>
            </div>
          )}
        />

        <KanbanColumn
          title="Working"
          count={workingEvents.length}
          color="bg-[--d-warning]/20 text-[--d-warning]"
          items={workingEvents}
          emptyText="No MCP tools executing"
          renderItem={(item) => {
            const toolName = item.tool.split("__").slice(2).join("__") || item.tool;
            return (
              <div
                className="p-3 rounded-lg transition-colors"
                style={{
                  background: 'color-mix(in srgb, var(--d-warning) 5%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--d-warning) 20%, transparent)',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-warning) 40%, transparent)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-warning) 20%, transparent)'; }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ background: 'var(--d-warning)' }} />
                    <span className="text-sm font-medium" style={{ color: 'var(--d-warning)' }}>{item.serverName}</span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{relativeTime(item.time)}</span>
                </div>
                <p className="text-xs font-mono truncate" style={{ color: 'var(--d-text-muted)' }}>{toolName}</p>
                {item.detail && (
                  <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'color-mix(in srgb, var(--d-text-muted) 70%, transparent)' }}>{item.detail}</p>
                )}
              </div>
            );
          }}
        />

        <KanbanColumn
          title="Done"
          count={doneEvents.length}
          color="bg-[--d-accent]/20 text-[--d-accent]"
          items={doneEvents}
          emptyText="No recent tool completions"
          renderItem={(item) => {
            const time = new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            const toolName = item.tool.split("__").slice(2).join("__") || item.tool;
            return (
              <div
                className="p-3 rounded-lg"
                style={{ background: 'var(--d-card)', border: '1px solid var(--d-border)' }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium" style={{ color: 'var(--d-success)' }}>{item.serverName}</span>
                  <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{time}</span>
                </div>
                <p className="text-xs font-mono truncate" style={{ color: 'var(--d-text-muted)' }}>{toolName}</p>
                {item.detail && (
                  <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'color-mix(in srgb, var(--d-text-muted) 70%, transparent)' }}>{item.detail}</p>
                )}
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
