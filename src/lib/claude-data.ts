import { readFileSync, existsSync, readdirSync, statSync, writeFileSync, copyFileSync, mkdirSync, renameSync } from "fs";
import { join } from "path";
import { MODEL_PRICING, type ModelFamily } from "./pricing";

const HOME = process.env.HOME || process.env.USERPROFILE || "";
const CLAUDE_DIR = join(HOME, ".claude");
const CLAUDE_JSON = join(HOME, ".claude.json");
const REGISTRY_PATH = join(CLAUDE_DIR, "agent-registry.json");
const AGENTS_DIR = join(CLAUDE_DIR, "agents");
const DISABLED_AGENTS_DIR = join(CLAUDE_DIR, "agents-disabled");

export interface DailyActivity {
  date: string;
  messageCount: number;
  sessionCount: number;
  toolCallCount: number;
}

export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  webSearchRequests: number;
  costUSD: number;
}

export interface StatsCache {
  version: number;
  lastComputedDate: string;
  dailyActivity: DailyActivity[];
  dailyModelTokens: { date: string; tokensByModel: Record<string, number> }[];
  modelUsage: Record<string, ModelUsage>;
  totalSessions: number;
  totalMessages: number;
  longestSession: {
    sessionId: string;
    duration: number;
    messageCount: number;
    timestamp: string;
  };
  firstSessionDate: string;
  hourCounts: Record<string, number>;
}

export interface McpServer {
  type: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
}

export interface AgentConfig {
  name: string;
  description: string;
  model: string;
  tools: string;
  filename: string;
}

export interface SkillConfig {
  name: string;
  description: string;
  filename: string;
}

export interface TeamTemplate {
  name: string;
  description: string;
  members: { name: string; agentType: string; model: string; role: string }[];
  filename: string;
}

function safeReadJson<T>(path: string, fallback: T): T {
  try {
    if (!existsSync(path)) return fallback;
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    return fallback;
  }
}

function safeReadText(path: string): string {
  try {
    if (!existsSync(path)) return "";
    return readFileSync(path, "utf-8");
  } catch {
    return "";
  }
}

export function getStatsCache(): StatsCache | null {
  return safeReadJson(join(CLAUDE_DIR, "stats-cache.json"), null);
}

export function getMcpServers(): Record<string, McpServer> {
  const config = safeReadJson<Record<string, unknown>>(CLAUDE_JSON, {});
  return (config.mcpServers as Record<string, McpServer>) || {};
}

/**
 * Strips everything that commonly carries credentials (args, env, headers,
 * URL user info and query string) before a server config leaves the machine's disk.
 */
export function publicMcpServers(servers: Record<string, McpServer>): Record<string, McpServer> {
  return Object.fromEntries(
    Object.entries(servers).map(([name, { type, command, url }]) => [
      name,
      { type: type ?? (url ? "http" : "stdio"), command, url: url && stripUrlSecrets(url) },
    ])
  );
}

function stripUrlSecrets(url: string): string {
  try {
    const { origin, pathname } = new URL(url);
    return origin + pathname;
  } catch {
    return "";
  }
}

export function getAgents(): AgentConfig[] {
  const agentsDir = join(CLAUDE_DIR, "agents");
  if (!existsSync(agentsDir)) return [];

  return readdirSync(agentsDir)
    .filter((f) => f.endsWith(".md"))
    .map((filename) => {
      const content = safeReadText(join(agentsDir, filename));
      const frontmatter = parseFrontmatter(content);
      return {
        name: frontmatter.name || filename.replace(".md", ""),
        description: frontmatter.description || "",
        model: frontmatter.model || "inherit",
        tools: frontmatter.tools || "all",
        filename,
      };
    });
}

export function getSkills(): SkillConfig[] {
  const commandsDir = join(CLAUDE_DIR, "commands");
  if (!existsSync(commandsDir)) return [];

  return readdirSync(commandsDir)
    .filter((f) => f.endsWith(".md"))
    .map((filename) => {
      const content = safeReadText(join(commandsDir, filename));
      const frontmatter = parseFrontmatter(content);
      return {
        name: frontmatter.name || filename.replace(".md", ""),
        description: frontmatter.description || "",
        filename,
      };
    });
}

export function getTeamTemplates(): TeamTemplate[] {
  const templatesDir = join(CLAUDE_DIR, "team-templates");
  if (!existsSync(templatesDir)) return [];

  return readdirSync(templatesDir)
    .filter((f) => f.endsWith(".json"))
    .map((filename) => {
      const data = safeReadJson<TeamTemplate>(join(templatesDir, filename), {
        name: filename.replace(".json", ""),
        description: "",
        members: [],
        filename,
      });
      return { ...data, filename };
    });
}

export function getActiveTeams(): { name: string; memberCount: number; lastModified: string }[] {
  const teamsDir = join(CLAUDE_DIR, "teams");
  if (!existsSync(teamsDir)) return [];

  return readdirSync(teamsDir)
    .filter((d) => {
      const configPath = join(teamsDir, d, "config.json");
      return existsSync(configPath);
    })
    .map((d) => {
      const configPath = join(teamsDir, d, "config.json");
      const config = safeReadJson<{ members?: unknown[] }>(configPath, {});
      const stat = statSync(configPath);
      return {
        name: d,
        memberCount: Array.isArray(config.members) ? config.members.length : 0,
        lastModified: stat.mtime.toISOString(),
      };
    });
}

export function getClaudeMd(): string {
  return safeReadText(join(CLAUDE_DIR, "CLAUDE.md"));
}

export function getSettings(): Record<string, unknown> {
  return safeReadJson(join(CLAUDE_DIR, "settings.json"), {});
}

export function getSessionHistory(limit = 20): { display: string; timestamp: number; project: string; sessionId: string }[] {
  const historyPath = join(CLAUDE_DIR, "history.jsonl");
  if (!existsSync(historyPath)) return [];

  const content = safeReadText(historyPath);
  const lines = content.trim().split("\n").filter(Boolean);
  const recent = lines.slice(-limit);

  return recent.map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      return { display: "", timestamp: 0, project: "", sessionId: "" };
    }
  }).reverse();
}

/** Usage and estimated cost across every known model of one family. */
function familyUsage(stats: StatsCache, family: ModelFamily) {
  const total = { tokens: 0, cacheReads: 0, cacheCreates: 0, cost: 0 };
  for (const [model, usage] of Object.entries(stats.modelUsage)) {
    const price = MODEL_PRICING[model];
    if (price?.family !== family) continue;
    const reads = usage.cacheReadInputTokens || 0;
    const creates = usage.cacheCreationInputTokens || 0;
    total.cacheReads += reads;
    total.cacheCreates += creates;
    total.tokens += usage.inputTokens + usage.outputTokens + reads + creates;
    total.cost +=
      (usage.inputTokens * price.input + usage.outputTokens * price.output +
        reads * price.cacheRead + creates * price.cacheWrite) / 1_000_000;
  }
  return total;
}

function cacheHitRate({ cacheReads, cacheCreates }: { cacheReads: number; cacheCreates: number }) {
  return cacheReads + cacheCreates > 0 ? (cacheReads / (cacheReads + cacheCreates)) * 100 : 0;
}

export function computeMetrics(stats: StatsCache) {
  const opus = familyUsage(stats, "opus");
  const sonnet = familyUsage(stats, "sonnet");

  const opusCacheHitRate = cacheHitRate(opus);
  const sonnetCacheHitRate = cacheHitRate(sonnet);

  // Estimate costs (subscription users get costUSD=0, so we calculate)
  const opusCost = opus.cost;
  const sonnetCost = sonnet.cost;
  const otherCost = familyUsage(stats, "haiku").cost + familyUsage(stats, "fable").cost;

  const totalMessages = stats.totalMessages;
  const totalSessions = stats.totalSessions;
  const avgMessagesPerSession = totalSessions > 0 ? Math.round(totalMessages / totalSessions) : 0;

  const peakHour = Object.entries(stats.hourCounts).reduce(
    (max, [hour, count]) => (count > max.count ? { hour: parseInt(hour), count } : max),
    { hour: 0, count: 0 }
  );

  const totalToolCalls = stats.dailyActivity.reduce((sum, d) => sum + d.toolCallCount, 0);

  return {
    opusCacheHitRate: opusCacheHitRate.toFixed(1),
    sonnetCacheHitRate: sonnetCacheHitRate.toFixed(1),
    estimatedCostUSD: (opusCost + sonnetCost + otherCost).toFixed(2),
    opusCostUSD: opusCost.toFixed(2),
    sonnetCostUSD: sonnetCost.toFixed(2),
    totalMessages,
    totalSessions,
    avgMessagesPerSession,
    peakHour: `${peakHour.hour}:00`,
    peakHourSessions: peakHour.count,
    totalToolCalls,
    opusTotalTokens: opus.tokens,
    sonnetTotalTokens: sonnet.tokens,
  };
}

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};

  const result: Record<string, string> = {};
  const lines = match[1].split("\n");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();
      result[key] = value;
    }
  }
  return result;
}

// --- Agent Registry ---

export interface RegistryAgent {
  id: string;
  name: string;
  category: string;
  description: string;
  model: string;
  tools: string[];
  status: "active" | "available";
  source: string;
  filename: string;
}

export interface AgentRegistry {
  version: number;
  generatedAt: string;
  agents: {
    active: RegistryAgent[];
    available: RegistryAgent[];
    totalCount: number;
  };
  skills: { id: string; name: string; description: string; status: string; source: string }[];
  teams: { name: string; description: string; members: { name: string; model: string; role: string }[] }[];
  categories: string[];
}

export function getAgentRegistry(): AgentRegistry | null {
  return safeReadJson<AgentRegistry | null>(REGISTRY_PATH, null);
}

export function activateAgent(agentId: string): { success: boolean; error?: string } {
  const registry = getAgentRegistry();
  if (!registry) return { success: false, error: "Registry not found" };

  const agent = registry.agents.available.find((a) => a.id === agentId);
  if (!agent) return { success: false, error: `Agent ${agentId} not found in available` };

  const sourcePath = join(agent.source, agent.filename);
  if (!existsSync(sourcePath)) return { success: false, error: `Source file not found: ${sourcePath}` };

  const destPath = join(AGENTS_DIR, agent.filename);
  try {
    mkdirSync(AGENTS_DIR, { recursive: true });
    // A disabled agent is moved back; a catalogue agent is copied so the catalogue keeps it.
    if (agent.source === DISABLED_AGENTS_DIR) renameSync(sourcePath, destPath);
    else copyFileSync(sourcePath, destPath);
    // Move agent from available to active in registry
    registry.agents.available = registry.agents.available.filter((a) => a.id !== agentId);
    registry.agents.active.push({ ...agent, status: "active", source: AGENTS_DIR });
    writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2));
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export function deactivateAgent(agentId: string): { success: boolean; error?: string } {
  const registry = getAgentRegistry();
  if (!registry) return { success: false, error: "Registry not found" };

  const agent = registry.agents.active.find((a) => a.id === agentId);
  if (!agent) return { success: false, error: `Agent ${agentId} not found in active` };

  const filePath = join(AGENTS_DIR, agent.filename);
  try {
    // Move the file aside instead of deleting it: it may be the only copy.
    mkdirSync(DISABLED_AGENTS_DIR, { recursive: true });
    if (existsSync(filePath)) renameSync(filePath, join(DISABLED_AGENTS_DIR, agent.filename));
    // Move agent from active to available in registry
    registry.agents.active = registry.agents.active.filter((a) => a.id !== agentId);
    registry.agents.available.push({ ...agent, status: "available", source: DISABLED_AGENTS_DIR });
    writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2));
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export function toggleMcpServer(name: string, enabled: boolean): { success: boolean; error?: string } {
  try {
    // Throws on a missing or unparsable file, so a bad read can never overwrite it.
    const config = JSON.parse(readFileSync(CLAUDE_JSON, "utf-8")) as Record<string, unknown>;
    const servers = (config.mcpServers || {}) as Record<string, unknown>;
    const disabledKey = "_disabled_mcpServers";
    const disabled = (config[disabledKey] || {}) as Record<string, unknown>;

    if (enabled) {
      // Move from disabled to active
      if (disabled[name]) {
        servers[name] = disabled[name];
        delete disabled[name];
      }
    } else {
      // Move from active to disabled
      if (servers[name]) {
        disabled[name] = servers[name];
        delete servers[name];
      }
    }

    config.mcpServers = servers;
    config[disabledKey] = disabled;
    writeFileSync(CLAUDE_JSON, JSON.stringify(config, null, 2));
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export function getDisabledMcpServers(): Record<string, McpServer> {
  const config = safeReadJson<Record<string, unknown>>(CLAUDE_JSON, {});
  return (config._disabled_mcpServers as Record<string, McpServer>) || {};
}
