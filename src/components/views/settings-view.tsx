"use client";

import { useEffect, useState, useCallback } from "react";
import type { AgentRegistry } from "@/lib/types";

export function SettingsView({ registry }: { registry: AgentRegistry }) {
  const [claudeMd, setClaudeMd] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setClaudeMd(data.claudeMd ?? "");
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchSettings, 0);
    return () => clearTimeout(first);
  }, [fetchSettings]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Config summary */}
      <div className="rounded-lg p-5" style={{ backgroundColor: 'var(--d-card)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--d-border)' }}>
        <h3 className="text-base font-medium mb-4" style={{ color: 'var(--d-text)' }}>System Configuration</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          <ConfigBlock label="Agents (Active)" value={String(registry.agents.active.length)} colorVar="var(--d-success)" />
          <ConfigBlock label="Agents (Catalog)" value={String(registry.agents.available.length)} colorVar="var(--d-text-secondary)" />
          <ConfigBlock label="Skills" value={String(registry.skills.length)} colorVar="var(--d-accent)" />
          <ConfigBlock label="Team Templates" value={String(registry.teams.length)} colorVar="var(--d-text-secondary)" />
          <ConfigBlock label="Categories" value={String(registry.categories.length)} colorVar="var(--d-text-secondary)" />
          <ConfigBlock label="Total Agents" value={String(registry.agents.totalCount)} colorVar="var(--d-text-secondary)" />
        </div>
      </div>

      {/* CLAUDE.md viewer */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--d-card)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--d-border)' }}>
        <div className="p-4 border-b" style={{ borderColor: 'var(--d-border)' }}>
          <h3 className="text-base font-medium" style={{ color: 'var(--d-text)' }}>CLAUDE.md</h3>
        </div>
        <div className="p-4 max-h-[600px] overflow-auto">
          {claudeMd ? (
            <pre className="text-sm whitespace-pre-wrap font-mono leading-relaxed" style={{ color: 'var(--d-text-secondary)' }}>
              {claudeMd}
            </pre>
          ) : (
            <p className="text-base text-center py-8" style={{ color: 'var(--d-text-muted)' }}>
              {claudeMd === null ? "Loading..." : "No ~/.claude/CLAUDE.md found"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfigBlock({
  label,
  value,
  colorVar,
}: {
  label: string;
  value: string;
  colorVar: string;
}) {
  return (
    <div className="p-3 rounded" style={{ backgroundColor: 'var(--d-sidebar)' }}>
      <span className="text-xs block" style={{ color: 'var(--d-text-muted)' }}>{label}</span>
      <span className="text-xl font-bold block mt-0.5" style={{ color: colorVar }}>{value}</span>
    </div>
  );
}
