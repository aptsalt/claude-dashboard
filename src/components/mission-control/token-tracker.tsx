"use client";

import { Badge } from "@/components/ui/badge";

interface Metrics {
  opusCacheHitRate: string;
  sonnetCacheHitRate: string;
  estimatedCostUSD: string;
  opusCostUSD: string;
  sonnetCostUSD: string;
  totalMessages: number;
  totalSessions: number;
  avgMessagesPerSession: number;
  peakHour: string;
  peakHourSessions: number;
  totalToolCalls: number;
  opusTotalTokens: number;
  sonnetTotalTokens: number;
}

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export function TokenTracker({
  metrics,
  activeAgentCount,
  activeMcpCount,
}: {
  metrics: Metrics;
  activeAgentCount: number;
  activeMcpCount: number;
}) {
  const totalTokens = metrics.opusTotalTokens + metrics.sonnetTotalTokens;
  const opusPct = totalTokens > 0 ? ((metrics.opusTotalTokens / totalTokens) * 100).toFixed(0) : "0";
  const sonnetPct = totalTokens > 0 ? ((metrics.sonnetTotalTokens / totalTokens) * 100).toFixed(0) : "0";

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
      <div className="p-3 border-b border-zinc-800">
        <h3 className="text-sm font-semibold text-zinc-200">Token Optimization</h3>
      </div>

      <div className="p-3 space-y-4">
        {/* Cost breakdown */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400">Estimated Total Cost</span>
            <span className="text-lg font-bold text-zinc-100">${metrics.estimatedCostUSD}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded bg-violet-500/5 border border-violet-500/20">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-violet-400">Opus</span>
                <span className="text-xs font-medium text-violet-300">${metrics.opusCostUSD}</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-0.5">{formatTokens(metrics.opusTotalTokens)} tokens ({opusPct}%)</p>
            </div>
            <div className="p-2 rounded bg-cyan-500/5 border border-cyan-500/20">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-cyan-400">Sonnet</span>
                <span className="text-xs font-medium text-cyan-300">${metrics.sonnetCostUSD}</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-0.5">{formatTokens(metrics.sonnetTotalTokens)} tokens ({sonnetPct}%)</p>
            </div>
          </div>
        </div>

        {/* Cache performance */}
        <div>
          <span className="text-xs text-zinc-400 block mb-2">Cache Hit Rates</span>
          <div className="space-y-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-violet-400">Opus Cache</span>
                <span className="text-[10px] text-zinc-300">{metrics.opusCacheHitRate}%</span>
              </div>
              <ProgressBar value={parseFloat(metrics.opusCacheHitRate)} max={100} color="bg-violet-500" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-cyan-400">Sonnet Cache</span>
                <span className="text-[10px] text-zinc-300">{metrics.sonnetCacheHitRate}%</span>
              </div>
              <ProgressBar value={parseFloat(metrics.sonnetCacheHitRate)} max={100} color="bg-cyan-500" />
            </div>
          </div>
        </div>

        {/* Ecosystem health */}
        <div>
          <span className="text-xs text-zinc-400 block mb-2">Ecosystem Health</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded bg-zinc-800/50">
              <span className="text-[10px] text-zinc-500">Active Agents</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-zinc-200">{activeAgentCount}</span>
                <Badge variant="secondary" className="bg-green-500/20 text-green-400 text-[9px]">live</Badge>
              </div>
            </div>
            <div className="p-2 rounded bg-zinc-800/50">
              <span className="text-[10px] text-zinc-500">MCP Servers</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-zinc-200">{activeMcpCount}</span>
                <Badge variant="secondary" className="bg-green-500/20 text-green-400 text-[9px]">connected</Badge>
              </div>
            </div>
            <div className="p-2 rounded bg-zinc-800/50">
              <span className="text-[10px] text-zinc-500">Avg Msgs/Session</span>
              <span className="text-sm font-bold text-zinc-200 block mt-0.5">{metrics.avgMessagesPerSession}</span>
            </div>
            <div className="p-2 rounded bg-zinc-800/50">
              <span className="text-[10px] text-zinc-500">Peak Hour</span>
              <span className="text-sm font-bold text-zinc-200 block mt-0.5">{metrics.peakHour}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
