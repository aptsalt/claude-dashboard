import { readFileSync, existsSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const HOME = process.env.HOME || process.env.USERPROFILE || "";
const SNAPSHOTS_DIR = join(HOME, ".claude", "token-snapshots");

export interface TokenSnapshot {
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

function ensureDir(): void {
  if (!existsSync(SNAPSHOTS_DIR)) {
    mkdirSync(SNAPSHOTS_DIR, { recursive: true });
  }
}

export function saveSnapshot(snapshot: TokenSnapshot): void {
  ensureDir();
  const filename = `${snapshot.date}.json`;
  writeFileSync(join(SNAPSHOTS_DIR, filename), JSON.stringify(snapshot, null, 2));
}

export function getSnapshot(date: string): TokenSnapshot | null {
  const filepath = join(SNAPSHOTS_DIR, `${date}.json`);
  if (!existsSync(filepath)) return null;
  try {
    return JSON.parse(readFileSync(filepath, "utf-8"));
  } catch {
    return null;
  }
}

export function getAllSnapshots(): TokenSnapshot[] {
  ensureDir();
  const { readdirSync } = require("fs") as typeof import("fs");
  const files = readdirSync(SNAPSHOTS_DIR).filter((f: string) => f.endsWith(".json")).sort();
  return files.map((f: string) => {
    try {
      return JSON.parse(readFileSync(join(SNAPSHOTS_DIR, f), "utf-8")) as TokenSnapshot;
    } catch {
      return null;
    }
  }).filter(Boolean) as TokenSnapshot[];
}

export function getLatestSnapshot(): TokenSnapshot | null {
  const snapshots = getAllSnapshots();
  return snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
}
