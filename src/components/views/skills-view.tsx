"use client";

import { useMemo } from "react";
import { KanbanColumn } from "./kanban-column";
import type { Skill, ClaudeEvent } from "@/lib/types";
import { useNow } from "@/lib/use-now";

interface SkillWorkingEvent {
  skillName: string;
  detail: string;
  time: number;
}

interface SkillDoneEvent {
  skillName: string;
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

export function SkillsView({ skills, events }: { skills: Skill[]; events: ClaudeEvent[] }) {
  const now = useNow();
  const oneHourAgo = now - 60 * 60 * 1000;
  const fourHoursAgo = now - 4 * 60 * 60 * 1000;
  const skillNames = useMemo(() => new Set(skills.map((s) => s.name)), [skills]);

  const extractSkillName = (tool: string): string | null => {
    if (tool.startsWith("skill:")) {
      const name = tool.slice(6);
      return skillNames.has(name) ? name : null;
    }
    return skillNames.has(tool) ? tool : null;
  };

  // Working: skill invocations (1 hour window)
  const workingEvents = useMemo<SkillWorkingEvent[]>(() => {
    return events
      .filter((e) => e.event === "tool_use" && e.receivedAt > oneHourAgo && e.tool && extractSkillName(e.tool) !== null)
      .map((e) => ({ skillName: extractSkillName(e.tool!)!, detail: e.detail || "", time: e.receivedAt }));
  }, [events, oneHourAgo, skillNames]);

  // Done: completed skill invocations (4 hour window)
  const doneEvents = useMemo<SkillDoneEvent[]>(() => {
    return events
      .filter((e) => e.event === "tool_complete" && e.receivedAt > fourHoursAgo && e.tool && extractSkillName(e.tool) !== null)
      .map((e) => ({ skillName: extractSkillName(e.tool!)!, detail: e.detail || "", time: e.receivedAt }));
  }, [events, fourHoursAgo, skillNames]);

  return (
    <div className="space-y-4 animate-fadeIn h-full flex flex-col">
      <div className="flex gap-3 flex-1 min-h-0">
        <KanbanColumn
          title="Inactive"
          count={0}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-border) 50%, transparent)', color: 'var(--d-text-muted)' }}
          items={[]}
          emptyText="Skills are always available"
          renderItem={() => null}
        />

        <KanbanColumn
          title="Active"
          count={skills.length}
          color=""
          colorStyle={{ backgroundColor: 'color-mix(in srgb, var(--d-accent) 20%, transparent)', color: 'var(--d-accent)' }}
          items={skills}
          emptyText="No skills configured"
          renderItem={(skill) => (
            <div
              className="p-3 rounded-lg transition-colors"
              style={{
                backgroundColor: 'var(--d-card)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--d-border)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--d-accent) 30%, transparent)'}
              onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--d-border)'}
            >
              <span className="text-sm font-mono" style={{ color: 'var(--d-accent)' }}>/{skill.name}</span>
              {skill.description && (
                <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--d-text-muted)' }}>{skill.description}</p>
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
          emptyText="No skills executing"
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
                  <span className="text-sm font-mono" style={{ color: 'var(--d-warning)' }}>/{item.skillName}</span>
                </div>
                <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{relativeTime(item.time)}</span>
              </div>
              {item.detail && (
                <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--d-text-muted)' }}>{item.detail}</p>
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
          emptyText="No recent invocations"
          renderItem={(item) => {
            const time = new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
                  <span className="text-sm font-mono" style={{ color: 'var(--d-accent)' }}>/{item.skillName}</span>
                  <span className="text-xs" style={{ color: 'var(--d-text-muted)' }}>{time}</span>
                </div>
                {item.detail && (
                  <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--d-text-muted)' }}>{item.detail}</p>
                )}
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
