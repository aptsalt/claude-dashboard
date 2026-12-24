"use client";

import { useEffect, useState, useCallback } from "react";
import { Badge } from "@/components/ui/badge";

interface TokenSnapshot {
  date: string;
  activeAgentCount: number;
  activeMcpCount: number;
  totalTokens: number;
  opusTokens: number;
  sonnetTokens: number;
  estimatedCostUSD: number;
  opusCostUSD: number;
  sonnetCostUSD: number;
  opusCacheHitRate: number;
  sonnetCacheHitRate: number;
  totalMessages: number;
  totalSessions: number;
  totalToolCalls: number;
  avgMessagesPerSession: number;
  configuration: {
    activeAgents: string[];
    activeMcps: string[];
    skillCount: number;
    teamTemplateCount: number;
  };
}

function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function DeltaBadge({ current, previous, suffix = "", invert = false }: { current: number; previous: number; suffix?: string; invert?: boolean }) {
  if (previous === 0) return null;
  const delta = current - previous;
  const pct = ((delta / previous) * 100).toFixed(1);
  const isPositive = delta > 0;
  const isGood = invert ? !isPositive : isPositive;

  return (
    <Badge
      variant="outline"
      className={`text-[9px] px-1 py-0 ${
        isGood ? "text-green-400 border-green-500/30" : "text-red-400 border-red-500/30"
      }`}
    >
      {isPositive ? "+" : ""}{pct}%{suffix}
    </Badge>
  );
}

export function SnapshotTracker() {
  const [snapshots, setSnapshots] = useState<TokenSnapshot[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchSnapshots = useCallback(async () => {
    try {
      const res = await fetch("/api/snapshots");
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data.snapshots || []);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchSnapshots, 0);
    return () => clearTimeout(first);
  }, [fetchSnapshots]);

  const takeSnapshot = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/snapshots", { method: "POST" });
      if (res.ok) {
        await fetchSnapshots();
      }
    } catch {
      // silent
    }
    setSaving(false);
  };

  const latest = snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
  const previous = snapshots.length > 1 ? snapshots[snapshots.length - 2] : null;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">Token Snapshots</h3>
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-xs">
            {snapshots.length} saved
          </Badge>
        </div>
        <button
          onClick={takeSnapshot}
          disabled={saving}
          className="px-3 py-1 text-[10px] font-medium rounded bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Take Snapshot"}
        </button>
      </div>

      <div className="p-3 space-y-3">
        {!latest ? (
          <p className="text-xs text-zinc-500 text-center py-4">
            No snapshots yet. Take your first snapshot to start tracking.
          </p>
        ) : (
          <>
            {/* Latest vs Previous comparison */}
            <div>
              <span className="text-[10px] text-zinc-500 block mb-2">
                Latest: {latest.date}
                {previous && <span className="text-zinc-600"> vs {previous.date}</span>}
              </span>

              <div className="grid grid-cols-2 gap-2">
                <MetricRow
                  label="Total Cost"
                  value={`$${latest.estimatedCostUSD.toFixed(2)}`}
                  current={latest.estimatedCostUSD}
                  previous={previous?.estimatedCostUSD}
                  invert
                />
                <MetricRow
                  label="Total Tokens"
                  value={formatTokens(latest.totalTokens)}
                  current={latest.totalTokens}
                  previous={previous?.totalTokens}
                />
                <MetricRow
                  label="Cache (Opus)"
                  value={`${latest.opusCacheHitRate}%`}
                  current={latest.opusCacheHitRate}
                  previous={previous?.opusCacheHitRate}
                />
                <MetricRow
                  label="Cache (Sonnet)"
                  value={`${latest.sonnetCacheHitRate}%`}
                  current={latest.sonnetCacheHitRate}
                  previous={previous?.sonnetCacheHitRate}
                />
                <MetricRow
                  label="Agents Active"
                  value={String(latest.activeAgentCount)}
                  current={latest.activeAgentCount}
                  previous={previous?.activeAgentCount}
                />
                <MetricRow
                  label="MCP Servers"
                  value={String(latest.activeMcpCount)}
                  current={latest.activeMcpCount}
                  previous={previous?.activeMcpCount}
                />
                <MetricRow
                  label="Messages"
                  value={latest.totalMessages.toLocaleString()}
                  current={latest.totalMessages}
                  previous={previous?.totalMessages}
                />
                <MetricRow
                  label="Avg Msgs/Session"
                  value={String(latest.avgMessagesPerSession)}
                  current={latest.avgMessagesPerSession}
                  previous={previous?.avgMessagesPerSession}
                />
              </div>
            </div>

            {/* Snapshot History */}
            {snapshots.length > 1 && (
              <div>
                <span className="text-[10px] text-zinc-500 block mb-2">History</span>
                <div className="space-y-1 max-h-[200px] overflow-auto">
                  {[...snapshots].reverse().map((snap) => (
                    <div
                      key={snap.date}
                      className="flex items-center justify-between py-1.5 px-2 rounded bg-zinc-800/30 text-[10px]"
                    >
                      <span className="text-zinc-400 tabular-nums">{snap.date}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-zinc-500">{snap.activeAgentCount} agents</span>
                        <span className="text-zinc-500">{formatTokens(snap.totalTokens)}</span>
                        <span className="text-amber-400 tabular-nums">${snap.estimatedCostUSD.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MetricRow({
  label,
  value,
  current,
  previous,
  invert = false,
}: {
  label: string;
  value: string;
  current: number;
  previous?: number;
  invert?: boolean;
}) {
  return (
    <div className="p-2 rounded bg-zinc-800/30">
      <span className="text-[10px] text-zinc-500">{label}</span>
      <div className="flex items-center gap-1.5 mt-0.5">
        <span className="text-xs font-bold text-zinc-200">{value}</span>
        {previous !== undefined && (
          <DeltaBadge current={current} previous={previous} invert={invert} />
        )}
      </div>
    </div>
  );
}
