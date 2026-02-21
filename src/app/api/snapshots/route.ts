import { NextRequest, NextResponse } from "next/server";
import { getAllSnapshots, saveSnapshot, type TokenSnapshot } from "@/lib/token-snapshots";
import { getStatsCache, computeMetrics, getAgentRegistry, getMcpServers, getSkills, getTeamTemplates } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshots = getAllSnapshots();
  return NextResponse.json({ snapshots });
}

export async function POST(request: NextRequest) {
  const stats = getStatsCache();
  if (!stats) {
    return NextResponse.json({ error: "No stats cache available" }, { status: 404 });
  }

  const metrics = computeMetrics(stats);
  const registry = getAgentRegistry();
  const mcpServers = getMcpServers();
  const skills = getSkills();
  const teamTemplates = getTeamTemplates();

  const today = new Date().toISOString().slice(0, 10);

  const snapshot: TokenSnapshot = {
    date: today,
    activeAgentCount: registry?.agents.active.length || 0,
    activeMcpCount: Object.keys(mcpServers).length,
    totalTokens: metrics.opusTotalTokens + metrics.sonnetTotalTokens,
    opusTokens: metrics.opusTotalTokens,
    sonnetTokens: metrics.sonnetTotalTokens,
    estimatedCostUSD: parseFloat(metrics.estimatedCostUSD),
    opusCostUSD: parseFloat(metrics.opusCostUSD),
    sonnetCostUSD: parseFloat(metrics.sonnetCostUSD),
    opusCacheHitRate: parseFloat(metrics.opusCacheHitRate),
    sonnetCacheHitRate: parseFloat(metrics.sonnetCacheHitRate),
    totalMessages: metrics.totalMessages,
    totalSessions: metrics.totalSessions,
    totalToolCalls: metrics.totalToolCalls,
    avgMessagesPerSession: metrics.avgMessagesPerSession,
    configuration: {
      activeAgents: registry?.agents.active.map((a) => a.id) || [],
      activeMcps: Object.keys(mcpServers),
      skillCount: skills.length,
      teamTemplateCount: teamTemplates.length,
    },
  };

  saveSnapshot(snapshot);

  return NextResponse.json({ success: true, snapshot });
}
