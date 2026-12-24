"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { KanbanColumn } from "./kanban-column";
import type { Team, ClaudeEvent } from "@/lib/types";
import { useNow } from "@/lib/use-now";

interface ActiveTeam {
  name: string;
  members: { name: string; agentId: string; agentType: string }[];
}

interface TeamWorkingEvent {
  teamName: string;
  tool: string;
  detail: string;
  time: number;
}

const modelColorStyles: Record<string, React.CSSProperties> = {
  opus: { backgroundColor: 'color-mix(in srgb, var(--d-violet) 20%, transparent)', color: 'var(--d-violet)' },
  sonnet: { backgroundColor: 'color-mix(in srgb, var(--d-accent) 20%, transparent)', color: 'var(--d-accent)' },
  haiku: { backgroundColor: 'color-mix(in srgb, var(--d-success) 20%, transparent)', color: 'var(--d-success)' },
};

const defaultModelStyle: React.CSSProperties = {
  backgroundColor: 'color-mix(in srgb, var(--d-border) 20%, transparent)',
  color: 'var(--d-text-muted)',
};

function getModelBadgeStyle(model: string): React.CSSProperties {
  for (const [key, val] of Object.entries(modelColorStyles)) {
    if (model.includes(key)) return val;
  }
  return defaultModelStyle;
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return `${Math.floor(diff / 3600000)}h ago`;
}

export function TeamsView({
  teams,
  activeTeams,
  events,
}: {
  teams: Team[];
  activeTeams: ActiveTeam[];
  events: ClaudeEvent[];
}) {
  const now = useNow();
  const oneHourAgo = now - 60 * 60 * 1000;
  const fourHoursAgo = now - 4 * 60 * 60 * 1000;

  // Working: recent Task tool_use events (1 hour window)
  const workingEvents = useMemo<TeamWorkingEvent[]>(() => {
    return events
      .filter(
        (e) =>
          e.event === "tool_use" &&
          e.receivedAt > oneHourAgo &&
          e.tool === "Task"
      )
      .map((e) => ({
        teamName: "team",
        tool: e.tool || "Task",
        detail: e.detail || "",
        time: e.receivedAt,
      }));
  }, [events, oneHourAgo]);

  // Done: completed Task events (4 hour window)
  const doneEvents = useMemo(() => {
    return events.filter(
      (e) =>
        (e.event === "tool_complete" && e.tool === "Task" && e.receivedAt > fourHoursAgo)
    );
  }, [events, fourHoursAgo]);

  return (
    <div className="space-y-4 animate-fadeIn h-full flex flex-col">
      <div className="flex gap-3 flex-1 min-h-0">
        <KanbanColumn
          title="Inactive"
          count={teams.length}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-border) 50%, transparent)', color: 'var(--d-text-muted)' }}
          items={teams}
          emptyText="No team templates"
          renderItem={(team) => (
            <div
              className="p-3 rounded-lg transition-colors"
              style={{
                backgroundColor: 'var(--d-card)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--d-border)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-border) 150%, white)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--d-border)'}
            >
              <span className="text-sm font-medium" style={{ color: 'var(--d-text)' }}>{team.name}</span>
              <p className="text-xs mt-0.5" style={{ color: 'var(--d-text-muted)' }}>{team.description}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {team.members.map((m) => (
                  <Badge
                    key={m.name}
                    variant="outline"
                    className="text-xs px-1.5 py-0"
                    style={getModelBadgeStyle(m.model)}
                  >
                    {m.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        />

        <KanbanColumn
          title="Active"
          count={activeTeams.length}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-success) 20%, transparent)', color: 'var(--d-success)' }}
          items={activeTeams}
          emptyText="No active teams"
          renderItem={(team) => (
            <div
              className="p-3 rounded-lg transition-colors"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--d-success) 5%, transparent)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'color-mix(in srgb, var(--d-success) 20%, transparent)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-success) 40%, transparent)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-success) 20%, transparent)'}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--d-success)' }} />
                <span className="text-sm font-medium" style={{ color: 'var(--d-text)' }}>{team.name}</span>
              </div>
              {team.members && team.members.length > 0 && (
                <div className="space-y-1">
                  {team.members.map((m) => (
                    <div key={m.name} className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--d-text-secondary)' }}>{m.name}</span>
                      <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{m.agentType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        />

        <KanbanColumn
          title="Working"
          count={workingEvents.length}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-warning) 20%, transparent)', color: 'var(--d-warning)' }}
          items={workingEvents}
          emptyText="No team tasks executing"
          renderItem={(item) => (
            <div
              className="p-3 rounded-lg transition-colors"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--d-warning) 5%, transparent)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'color-mix(in srgb, var(--d-warning) 20%, transparent)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-warning) 40%, transparent)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-warning) 20%, transparent)'}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ backgroundColor: 'var(--d-warning)' }} />
                  <span className="text-sm font-semibold font-mono" style={{ color: 'var(--d-warning)' }}>
                    {item.tool}
                  </span>
                </div>
                <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{relativeTime(item.time)}</span>
              </div>
              {item.detail && (
                <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--d-text-muted)' }}>
                  {item.detail.length > 60 ? item.detail.slice(0, 60) + "..." : item.detail}
                </p>
              )}
            </div>
          )}
        />

        <KanbanColumn
          title="Done"
          count={doneEvents.length}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-accent) 20%, transparent)', color: 'var(--d-accent)' }}
          items={doneEvents}
          emptyText="No completed team tasks"
          renderItem={(event) => {
            const time = new Date(event.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            return (
              <div
                className="p-3 rounded-lg"
                style={{
                  backgroundColor: 'var(--d-card)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--d-border)',
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium" style={{ color: 'var(--d-accent)' }}>{event.tool || "Task"}</span>
                  <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{time}</span>
                </div>
                {event.detail && (
                  <p className="text-xs font-mono truncate" style={{ color: 'var(--d-text-muted)' }}>{event.detail}</p>
                )}
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
