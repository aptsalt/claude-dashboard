"use client";

import { TokenTracker } from "@/components/mission-control/token-tracker";
import { SnapshotTracker } from "@/components/mission-control/snapshot-tracker";
import type { Metrics, AgentRegistry } from "@/lib/types";

export function AnalyticsView({
  metrics,
  registry,
  mcpActiveCount,
}: {
  metrics: Metrics;
  registry: AgentRegistry;
  mcpActiveCount: number;
}) {
  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TokenTracker
          metrics={metrics}
          activeAgentCount={registry.agents.active.length}
          activeMcpCount={mcpActiveCount}
        />
        <SnapshotTracker />
      </div>

      {/* Configuration Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg p-5" style={{ backgroundColor: 'var(--d-card)', borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--d-border)' }}>
          <h3 className="text-base font-medium mb-4" style={{ color: 'var(--d-text)' }}>Configuration Summary</h3>
          <div className="space-y-3">
            <ConfigRow label="Active Agents" value={registry.agents.active.length} colorVar="var(--d-success)" />
            <ConfigRow label="Available (catalog)" value={registry.agents.available.length} colorVar="var(--d-text-secondary)" />
            <ConfigRow label="Active MCP Servers" value={mcpActiveCount} colorVar="var(--d-success)" />
            <ConfigRow label="Skills" value={registry.skills.length} colorVar="var(--d-accent)" />
            <ConfigRow label="Team Templates" value={registry.teams.length} colorVar="var(--d-text-secondary)" />
            <ConfigRow label="Categories" value={registry.categories.length} colorVar="var(--d-text-secondary)" last />
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfigRow({
  label,
  value,
  colorVar,
  last = false,
}: {
  label: string;
  value: number;
  colorVar: string;
  last?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between py-2 ${last ? "" : "border-b"}`} style={last ? undefined : { borderColor: 'var(--d-border)' }}>
      <span className="text-sm" style={{ color: 'var(--d-text-muted)' }}>{label}</span>
      <span className="text-base font-bold" style={{ color: colorVar }}>{value}</span>
    </div>
  );
}
