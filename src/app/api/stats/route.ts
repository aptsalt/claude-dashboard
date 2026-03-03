import { NextResponse } from "next/server";
import { getStatsCache, computeMetrics } from "@/lib/claude-data";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

export const dynamic = "force-dynamic";

const HOME = homedir();
const CLAUDE_DIR = join(HOME, ".claude");
const CACHE_PATH = join(CLAUDE_DIR, "stats-cache.json");
const SESSION_LOGS = join(CLAUDE_DIR, "session-logs");

function buildFromSessionLogs() {
  if (!existsSync(SESSION_LOGS)) return null;

  const dailyMap = new Map<string, { date: string; messageCount: number; sessionCount: number; toolCallCount: number }>();
  const hourCounts: Record<string, number> = {};
  let totalSessions = 0;
  let totalMessages = 0;
  let firstSessionDate = "";
  let totalCost = 0;
  let longestDuration = 0;
  let longestTurns = 0;

  const files = readdirSync(SESSION_LOGS)
    .filter(f => f.endsWith(".jsonl") && !f.startsWith("tools-"))
    .sort();

  for (const file of files) {
    const date = file.replace(".jsonl", "");
    const lines = readFileSync(join(SESSION_LOGS, file), "utf8").split("\n").filter(Boolean);

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);
        if (entry.event !== "session_end") continue;

        totalSessions++;
        const turns = entry.turns || 0;
        totalMessages += turns;
        totalCost += entry.total_cost_usd || 0;
        if (!firstSessionDate || date < firstSessionDate) firstSessionDate = date;

        const ts = new Date(entry.ts || Date.now());
        const hour = ts.getHours().toString();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;

        const ex = dailyMap.get(date) || { date, messageCount: 0, sessionCount: 0, toolCallCount: 0 };
        ex.sessionCount++;
        ex.messageCount += turns;
        dailyMap.set(date, ex);

        if ((entry.total_duration_ms || 0) > longestDuration) {
          longestDuration = entry.total_duration_ms || 0;
          longestTurns = turns;
        }
      } catch {}
    }
  }

  const dailyActivity = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const cache = {
    version: 1,
    lastComputedDate: new Date().toISOString(),
    dailyActivity,
    dailyModelTokens: dailyActivity.map(d => ({ date: d.date, tokensByModel: {} })),
    modelUsage: {
      "claude-sonnet-4-6": {
        inputTokens: 0, outputTokens: 0,
        cacheReadInputTokens: 0, cacheCreationInputTokens: 0,
        webSearchRequests: 0, costUSD: totalCost,
      }
    },
    totalSessions,
    totalMessages,
    longestSession: { sessionId: "", duration: longestDuration, messageCount: longestTurns, timestamp: new Date().toISOString() },
    firstSessionDate: firstSessionDate || new Date().toISOString().split("T")[0],
    hourCounts,
  };

  try { writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2)); } catch {}
  return cache;
}

export async function GET() {
  let stats = getStatsCache();

  // Auto-build from session logs if cache is missing
  if (!stats) {
    stats = buildFromSessionLogs() as typeof stats;
  }

  if (!stats) {
    // Return empty stats instead of 404 — dashboard should always load
    return NextResponse.json({
      stats: {
        dailyActivity: [], dailyModelTokens: [], hourCounts: {},
        totalSessions: 0, totalMessages: 0,
        longestSession: { duration: 0, messageCount: 0 },
        firstSessionDate: "",
      },
      metrics: {
        opusCacheHitRate: "0.0", sonnetCacheHitRate: "0.0",
        estimatedCostUSD: "0.00", opusCostUSD: "0.00", sonnetCostUSD: "0.00",
        totalMessages: 0, totalSessions: 0, avgMessagesPerSession: 0,
        peakHour: "0:00", peakHourSessions: 0, totalToolCalls: 0,
        opusTotalTokens: 0, sonnetTotalTokens: 0,
      },
    });
  }

  const metrics = computeMetrics(stats);
  return NextResponse.json({ stats, metrics });
}
