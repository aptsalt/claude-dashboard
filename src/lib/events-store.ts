// In-memory event store with JSONL file persistence
// Events received via POST from Claude Code hooks
// Pattern: Self-Learning Architecture — persist everything, learn from history

import { appendReceipt } from "./receipts";
import { existsSync, mkdirSync, appendFileSync, readFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

export interface ClaudeEvent {
  event: string;
  timestamp: string;
  tool?: string;
  detail?: string;
  message?: string;
  status?: string;
  sessionId?: string;
  type?: string;
  receivedAt: number;
}

const MAX_EVENTS = 500;
const events: ClaudeEvent[] = [];
const EVENTS_DIR = join(homedir(), ".claude", "events");
let hydrated = false;

function ensureEventsDir(): void {
  if (!existsSync(EVENTS_DIR)) {
    mkdirSync(EVENTS_DIR, { recursive: true });
  }
}

function todayFile(): string {
  return join(EVENTS_DIR, `${new Date().toISOString().slice(0, 10)}.jsonl`);
}

// Hydrate from today's JSONL file on first access
function hydrateFromDisk(): void {
  if (hydrated) return;
  hydrated = true;
  try {
    ensureEventsDir();
    const file = todayFile();
    if (!existsSync(file)) return;
    const lines = readFileSync(file, "utf-8").trim().split("\n").filter(Boolean);
    const diskEvents: ClaudeEvent[] = [];
    for (const line of lines) {
      try {
        diskEvents.push(JSON.parse(line));
      } catch {
        // skip malformed lines
      }
    }
    // Load most recent events from disk (up to MAX_EVENTS)
    const toLoad = diskEvents.slice(-MAX_EVENTS);
    events.push(...toLoad.reverse()); // newest first
    if (events.length > MAX_EVENTS) events.length = MAX_EVENTS;
  } catch {
    // Persistence should never block operation
  }
}

function persistEvent(event: ClaudeEvent): void {
  try {
    ensureEventsDir();
    appendFileSync(todayFile(), JSON.stringify(event) + "\n", "utf-8");
  } catch {
    // Persistence should never block operation
  }
}

export function addEvent(event: ClaudeEvent): void {
  hydrateFromDisk();
  const enriched = { ...event, receivedAt: Date.now() };
  events.unshift(enriched);
  if (events.length > MAX_EVENTS) {
    events.length = MAX_EVENTS;
  }

  // Persist to disk
  persistEvent(enriched);

  // Auto-generate receipts for key events
  try {
    if (event.event === "session_end") {
      appendReceipt("agent", "session", "session_end", event.message || "completed");
    } else if (event.event === "tool_complete" && event.tool?.startsWith("mcp__")) {
      const parts = event.tool.split("__");
      const serverName = parts[1] || "unknown";
      appendReceipt("mcp", serverName, "tool_complete", event.tool);
    }
  } catch {
    // Receipt writing should never block event ingestion
  }
}

export function getEvents(limit = 100): ClaudeEvent[] {
  hydrateFromDisk();
  return events.slice(0, limit);
}

export function getEventCounts(): Record<string, number> {
  hydrateFromDisk();
  const counts: Record<string, number> = {};
  for (const event of events) {
    counts[event.event] = (counts[event.event] || 0) + 1;
  }
  return counts;
}

export function getToolStats(): { tool: string; count: number; errors: number }[] {
  hydrateFromDisk();
  const tools: Record<string, { count: number; errors: number }> = {};
  for (const event of events) {
    if (event.tool) {
      if (!tools[event.tool]) tools[event.tool] = { count: 0, errors: 0 };
      tools[event.tool].count++;
      if (event.status === "error") tools[event.tool].errors++;
    }
  }
  return Object.entries(tools)
    .map(([tool, stats]) => ({ tool, ...stats }))
    .sort((a, b) => b.count - a.count);
}

export function clearEvents(): void {
  events.length = 0;
}
