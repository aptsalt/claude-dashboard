export type ViewType = "home" | "agents" | "mcp" | "skills" | "teams" | "analytics" | "live" | "settings";

export interface RegistryAgent {
  id: string;
  name: string;
  category: string;
  description: string;
  model: string;
  tools: string[];
  status: "active" | "available";
}

export interface AgentRegistry {
  version: number;
  generatedAt: string;
  agents: {
    active: RegistryAgent[];
    available: RegistryAgent[];
    totalCount: number;
  };
  skills: Skill[];
  teams: Team[];
  categories: string[];
}

export interface McpServer {
  type: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
}

export interface StatsData {
  stats: {
    dailyActivity: { date: string; messageCount: number; sessionCount: number; toolCallCount: number }[];
    dailyModelTokens: { date: string; tokensByModel: Record<string, number> }[];
    hourCounts: Record<string, number>;
    totalSessions: number;
    totalMessages: number;
    longestSession: { duration: number; messageCount: number };
    firstSessionDate: string;
  };
  metrics: Metrics;
}

export interface Metrics {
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

export interface Skill {
  id: string;
  name: string;
  description: string;
  status: string;
  source: string;
}

export interface Team {
  name: string;
  description: string;
  members: { name: string; model: string; role: string }[];
}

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

export interface Receipt {
  time: string;
  type: string;
  name: string;
  action: string;
  detail: string;
}

export interface EcosystemNode {
  id: string;
  type: "agent" | "mcp" | "skill" | "team";
  label: string;
  active: boolean;
  activityLevel: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface ToolStat { tool: string; count: number; errors: number }
export interface DailyCost { date: string; opus: number; sonnet: number; total: number }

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
