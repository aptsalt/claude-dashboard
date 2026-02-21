"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Metrics {
  opusCacheHitRate: string;
  sonnetCacheHitRate: string;
  estimatedCostUSD: string;
  opusCostUSD: string;
  sonnetCostUSD: string;
  opusTotalTokens: number;
  sonnetTotalTokens: number;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

function CacheBar({ label, rate, color }: { label: string; rate: string; color: string }) {
  const pct = parseFloat(rate);
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="text-zinc-200 font-mono">{rate}%</span>
      </div>
      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function CacheMetrics({ metrics }: { metrics: Metrics }) {
  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader>
        <CardTitle className="text-zinc-100 text-sm">Cache & Cost Efficiency</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <CacheBar label="Opus Cache Hit Rate" rate={metrics.opusCacheHitRate} color="#8b5cf6" />
        <CacheBar label="Sonnet Cache Hit Rate" rate={metrics.sonnetCacheHitRate} color="#06b6d4" />

        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-400">Estimated Total Cost</span>
            <span className="text-zinc-100 font-mono font-bold">${metrics.estimatedCostUSD}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">Opus 4.6</span>
            <span className="text-violet-400 font-mono">${metrics.opusCostUSD} ({formatTokens(metrics.opusTotalTokens)} tokens)</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">Sonnet 4</span>
            <span className="text-cyan-400 font-mono">${metrics.sonnetCostUSD} ({formatTokens(metrics.sonnetTotalTokens)} tokens)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
