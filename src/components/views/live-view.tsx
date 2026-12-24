"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Terminal,
  FileText,
  Pencil,
  Search,
  Globe,
  Bot,
  Server,
  Zap,
  MessageSquare,
  LogOut,
  LogIn,
  Archive,
  CheckCircle,
  XCircle,
} from "lucide-react";
import type { ClaudeEvent } from "@/lib/types";

const EVENT_STYLES: Record<string, { color: string; label: string }> = {
  session_start: { color: "text-emerald-400", label: "START" },
  session_end: { color: "text-rose-400", label: "END" },
  tool_use: { color: "text-cyan-400", label: "EXEC" },
  tool_complete: { color: "text-green-400", label: "DONE" },
  tool_error: { color: "text-red-500", label: "ERROR" },
  prompt_submit: { color: "text-violet-400", label: "PROMPT" },
  context_compact: { color: "text-amber-400", label: "COMPACT" },
};

function getToolIcon(tool?: string, size = 12) {
  if (!tool) return <Zap size={size} />;
  if (tool === "Bash") return <Terminal size={size} />;
  if (tool === "Read") return <FileText size={size} />;
  if (tool === "Write" || tool === "Edit" || tool === "MultiEdit") return <Pencil size={size} />;
  if (tool === "Grep" || tool === "Glob") return <Search size={size} />;
  if (tool === "WebFetch" || tool === "WebSearch") return <Globe size={size} />;
  if (tool === "Task") return <Bot size={size} />;
  if (tool.startsWith("mcp__")) return <Server size={size} />;
  return <Zap size={size} />;
}

function getEventIcon(event: string, size = 12) {
  if (event === "session_start") return <LogIn size={size} />;
  if (event === "session_end") return <LogOut size={size} />;
  if (event === "prompt_submit") return <MessageSquare size={size} />;
  if (event === "context_compact") return <Archive size={size} />;
  if (event === "tool_error") return <XCircle size={size} />;
  return <Zap size={size} />;
}

function formatTool(tool: string): string {
  if (tool.startsWith("mcp__")) {
    const parts = tool.split("__");
    return `${parts[1]}:${parts.slice(2).join("_") || ""}`;
  }
  return tool;
}

function formatDetail(event: ClaudeEvent): string {
  if (event.detail) {
    if (event.detail.includes("\\") || event.detail.includes("/")) {
      const parts = event.detail.replace(/\\/g, "/").split("/");
      if (parts.length > 3) return ".../" + parts.slice(-2).join("/");
    }
    return event.detail.length > 120 ? event.detail.slice(0, 120) + "..." : event.detail;
  }
  if (event.message && event.message !== event.tool) {
    return event.message.length > 120 ? event.message.slice(0, 120) + "..." : event.message;
  }
  return "";
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 1000) return "now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  return `${Math.floor(diff / 3600000)}h`;
}

interface ToolStat {
  tool: string;
  count: number;
  errors: number;
}

export function LiveView() {
  const [events, setEvents] = useState<ClaudeEvent[]>([]);
  const [toolStats, setToolStats] = useState<ToolStat[]>([]);
  const [heartbeat, setHeartbeat] = useState(false);
  const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set());

  const fetchEvents = useCallback(async () => {
    try {
      const [eventsRes, statsRes] = await Promise.all([
        fetch("/api/events?limit=200"),
        fetch("/api/events?view=stats"),
      ]);
      if (eventsRes.ok) {
        setEvents(await eventsRes.json());
        setHeartbeat(true);
        setTimeout(() => setHeartbeat(false), 300);
      }
      if (statsRes.ok) {
        const data = await statsRes.json();
        setToolStats(data.toolStats || []);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchEvents, 0);
    const interval = setInterval(fetchEvents, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [fetchEvents]);

  const toggleFilter = (type: string) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const filtered =
    activeFilters.size > 0
      ? events.filter((e) => activeFilters.has(e.event))
      : events;

  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.event] = (counts[e.event] || 0) + 1;
  }

  return (
    <div className="h-full flex flex-col animate-fadeIn gap-3">
      {/* Header: title + heartbeat + inline tool stats */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold" style={{ color: 'var(--d-text)' }}>Live Feed</h2>
          <div className="relative flex items-center">
            <div
              className="w-2 h-2 rounded-full transition-colors"
              style={{ backgroundColor: heartbeat ? 'var(--d-success)' : 'color-mix(in srgb, var(--d-success) 60%, transparent)' }}
            />
            {heartbeat && (
              <div className="absolute inset-0 w-2 h-2 rounded-full animate-ping opacity-40" style={{ backgroundColor: 'var(--d-success)' }} />
            )}
          </div>
          <span className="text-xs tabular-nums" style={{ color: 'var(--d-text-muted)' }}>
            {events.length} events
          </span>
        </div>
        {toolStats.length > 0 && (
          <>
            <div className="h-3.5 w-px" style={{ backgroundColor: 'var(--d-border)' }} />
            {toolStats.slice(0, 8).map((ts) => (
              <div key={ts.tool} className="flex items-center gap-1">
                <span style={{ color: 'var(--d-text-muted)' }}>{getToolIcon(ts.tool, 11)}</span>
                <span className="text-xs font-mono" style={{ color: 'var(--d-text-muted)' }}>
                  {formatTool(ts.tool)}
                </span>
                <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--d-text)' }}>
                  {ts.count}
                </span>
                {ts.errors > 0 && (
                  <span className="text-[10px] font-bold tabular-nums" style={{ color: 'var(--d-danger)' }}>
                    {ts.errors}!
                  </span>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Filter chips */}
      <div className="flex gap-1.5 flex-wrap">
        {Object.entries(EVENT_STYLES).map(([type, { color, label }]) => {
          const count = counts[type] || 0;
          const active = activeFilters.has(type);
          return (
            <button
              key={type}
              onClick={() => toggleFilter(type)}
              className={`flex items-center gap-1 px-2 py-0.5 text-[10px] rounded-full font-mono transition-all ${
                active
                  ? `${color} bg-current/10 ring-1 ring-current/20`
                  : ""
              }`}
              style={active ? undefined : {
                backgroundColor: 'var(--d-sidebar)',
                color: activeFilters.size > 0 ? 'color-mix(in srgb, var(--d-text-muted) 50%, transparent)' : 'var(--d-text-muted)',
              }}
            >
              {label}
              {count > 0 && (
                <span className="tabular-nums opacity-60">{count}</span>
              )}
            </button>
          );
        })}
        {activeFilters.size > 0 && (
          <button
            onClick={() => setActiveFilters(new Set())}
            className="text-[10px] px-2"
            style={{ color: 'var(--d-text-muted)', opacity: 0.6 }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Column header */}
      <div className="flex items-center px-3 text-xs uppercase tracking-wider font-medium select-none" style={{ color: 'var(--d-text-muted)' }}>
        <span className="w-10 shrink-0">Time</span>
        <span className="w-[72px] shrink-0">Event</span>
        <span className="w-28 shrink-0">Tool</span>
        <span className="flex-1 min-w-0">Detail</span>
        <span className="w-5 shrink-0" />
      </div>

      {/* Event rows — single-line, dense, all info visible */}
      <div className="flex-1 overflow-auto rounded-lg" style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'color-mix(in srgb, var(--d-border) 40%, transparent)', backgroundColor: 'color-mix(in srgb, var(--d-card) 40%, transparent)' }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Zap size={20} className="mb-2" style={{ color: 'var(--d-text-muted)', opacity: 0.4 }} />
            <p className="text-sm" style={{ color: 'var(--d-text-muted)' }}>Waiting for events...</p>
            <p className="text-xs mt-1" style={{ color: 'var(--d-text-muted)', opacity: 0.6 }}>
              Events appear as Claude Code sessions run
            </p>
          </div>
        ) : (
          filtered.slice(0, 200).map((event, idx) => {
            const style = EVENT_STYLES[event.event] || {
              color: "text-zinc-500",
              label: event.event.toUpperCase().slice(0, 8),
            };
            const isError =
              event.status === "error" || event.event === "tool_error";
            const detail = formatDetail(event);

            return (
              <div
                key={`${event.receivedAt}-${idx}`}
                className="flex items-center h-7 px-3 border-b text-[11px] transition-colors"
                style={{
                  borderColor: 'color-mix(in srgb, var(--d-border) 20%, transparent)',
                  backgroundColor: isError
                    ? 'color-mix(in srgb, var(--d-danger) 3%, transparent)'
                    : idx % 2 !== 0
                      ? 'color-mix(in srgb, var(--d-sidebar) 30%, transparent)'
                      : undefined,
                }}
              >
                {/* Relative time */}
                <span className="w-10 shrink-0 text-[10px] tabular-nums" style={{ color: 'var(--d-text-muted)', opacity: 0.7 }}>
                  {relativeTime(event.receivedAt)}
                </span>

                {/* Event type with icon */}
                <span
                  className={`w-[72px] shrink-0 flex items-center gap-1 text-[10px] font-mono ${style.color}`}
                >
                  {event.tool
                    ? getToolIcon(event.tool, 11)
                    : getEventIcon(event.event, 11)}
                  {style.label}
                </span>

                {/* Tool name */}
                <span
                  className="w-28 shrink-0 font-mono font-semibold truncate"
                  style={{ color: isError ? 'var(--d-danger)' : 'var(--d-text-secondary)' }}
                >
                  {event.tool ? formatTool(event.tool) : "—"}
                </span>

                {/* Detail — fills remaining width */}
                <span className="flex-1 min-w-0 truncate font-mono" style={{ color: 'var(--d-text-muted)' }}>
                  {detail}
                </span>

                {/* Status indicator */}
                <span className="w-5 shrink-0 flex justify-center">
                  {isError && <XCircle size={11} style={{ color: 'var(--d-danger)' }} />}
                  {event.status === "ok" && event.event === "tool_complete" && (
                    <CheckCircle size={11} style={{ color: 'var(--d-success)' }} />
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
