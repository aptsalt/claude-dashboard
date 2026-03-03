import { NextResponse } from "next/server";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

export const dynamic = "force-dynamic";

const HOME = homedir();
const CLAUDE_DIR = join(HOME, ".claude");
const CACHE_PATH = join(CLAUDE_DIR, "stats-cache.json");
const SESSION_LOGS = join(CLAUDE_DIR, "session-logs");

interface DailyActivity {
  date: string;
  messageCount: number;
  sessionCount: number;
  toolCallCount: number;
}

function buildStatsFromSessionLogs() {
  const dailyMap = new Map<string, DailyActivity>();
  const hourCounts: Record<string, number> = {};
  let totalSessions = 0;
  let totalMessages = 0;
  let firstSessionDate = "";
  let totalCost = 0;
  let longestDuration = 0;
  let longestTurns = 0;

  if (!existsSync(SESSION_LOGS)) {
    return null;
  }

  const files = readdirSync(SESSION_LOGS)
    .filter(f => f.endsWith(".jsonl") && !f.startsWith("tools-"))
    .sort();

  for (const file of files) {
    const date = file.replace(".jsonl", "");
    const lines = readFileSync(join(SESSION_LOGS, file), "utf8")
      .split("\n").filter(Boolean);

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

        const existing = dailyMap.get(date) || {
          date, messageCount: 0, sessionCount: 0, toolCallCount: 0
        };
        existing.sessionCount++;
        existing.messageCount += turns;
        dailyMap.set(date, existing);

        if ((entry.total_duration_ms || 0) > longestDuration) {
          longestDuration = entry.total_duration_ms || 0;
          longestTurns = turns;
        }
      } catch {}
    }
  }

  const dailyActivity = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    version: 1,
    lastComputedDate: new Date().toISOString(),
    dailyActivity,
    dailyModelTokens: dailyActivity.map(d => ({ date: d.date, tokensByModel: {} })),
    modelUsage: {
      "claude-sonnet-4-6": {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadInputTokens: 0,
        cacheCreationInputTokens: 0,
        webSearchRequests: 0,
        costUSD: totalCost,
      }
    },
    totalSessions,
    totalMessages,
    longestSession: {
      sessionId: "",
      duration: longestDuration,
      messageCount: longestTurns,
      timestamp: new Date().toISOString(),
    },
    firstSessionDate: firstSessionDate || new Date().toISOString().split("T")[0],
    hourCounts,
  };
}

export async function POST() {
  try {
    // Try reading existing cache first
    if (existsSync(CACHE_PATH)) {
      const raw = readFileSync(CACHE_PATH, "utf-8");
      const stats = JSON.parse(raw);
      return NextResponse.json({ ok: true, lastComputedDate: stats.lastComputedDate, source: "cache" });
    }

    // Build from session logs
    const stats = buildStatsFromSessionLogs();
    if (stats) {
      writeFileSync(CACHE_PATH, JSON.stringify(stats, null, 2));
      return NextResponse.json({ ok: true, lastComputedDate: stats.lastComputedDate, source: "session-logs" });
    }

    return NextResponse.json({ ok: false, error: "No session data found" }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
