"use client";

import { useEffect, useState, useCallback } from "react";
import { IconRail } from "@/components/layout/icon-rail";
import { HeaderBar } from "@/components/layout/header-bar";
import { HomeView } from "@/components/views/home-view";
import { AgentsView } from "@/components/views/agents-view";
import { McpView } from "@/components/views/mcp-view";
import { SkillsView } from "@/components/views/skills-view";
import { TeamsView } from "@/components/views/teams-view";
import { AnalyticsView } from "@/components/views/analytics-view";
import { LiveView } from "@/components/views/live-view";
import { InfrastructureView } from "@/components/views/infrastructure-view";
import { SettingsView } from "@/components/views/settings-view";
import type { ViewType, AgentRegistry, McpServer, StatsData, ClaudeEvent } from "@/lib/types";

interface ActiveTeam {
  name: string;
  members: { name: string; agentId: string; agentType: string }[];
}

const EMPTY_STATS: StatsData = {
  stats: {
    dailyActivity: [],
    dailyModelTokens: [],
    hourCounts: {},
    totalSessions: 0,
    totalMessages: 0,
    longestSession: { duration: 0, messageCount: 0 },
    firstSessionDate: "",
  },
  metrics: {
    opusCacheHitRate: "0.0",
    sonnetCacheHitRate: "0.0",
    estimatedCostUSD: "0.00",
    opusCostUSD: "0.00",
    sonnetCostUSD: "0.00",
    totalMessages: 0,
    totalSessions: 0,
    avgMessagesPerSession: 0,
    peakHour: "0:00",
    peakHourSessions: 0,
    totalToolCalls: 0,
    opusTotalTokens: 0,
    sonnetTotalTokens: 0,
  },
};

const EMPTY_REGISTRY: AgentRegistry = {
  version: 1,
  generatedAt: new Date().toISOString(),
  agents: { active: [], available: [], totalCount: 0 },
  skills: [],
  teams: [],
  categories: [],
};

export default function MissionControl() {
  const [activeView, setActiveView] = useState<ViewType>("infrastructure");
  const [registry, setRegistry] = useState<AgentRegistry>(EMPTY_REGISTRY);
  const [mcpActive, setMcpActive] = useState<Record<string, McpServer>>({});
  const [mcpDisabled, setMcpDisabled] = useState<Record<string, McpServer>>({});
  const [statsData, setStatsData] = useState<StatsData>(EMPTY_STATS);
  const [loaded, setLoaded] = useState(false);
  const [events, setEvents] = useState<ClaudeEvent[]>([]);
  const [activeTeams, setActiveTeams] = useState<ActiveTeam[]>([]);
  const [toggleLoading, setToggleLoading] = useState<string | null>(null);
  const [mcpToggleLoading, setMcpToggleLoading] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState("");
  const [railExpanded, setRailExpanded] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [registryRes, mcpRes, statsRes, eventsRes, agentsRes] = await Promise.all([
        fetch("/api/registry"),
        fetch("/api/mcp"),
        fetch("/api/stats"),
        fetch("/api/events"),
        fetch("/api/agents"),
      ]);

      if (registryRes.ok) setRegistry(await registryRes.json());
      if (mcpRes.ok) {
        const data = await mcpRes.json();
        setMcpActive(data.active || data);
        setMcpDisabled(data.disabled || {});
      }
      if (statsRes.ok) setStatsData(await statsRes.json());
      if (eventsRes.ok) setEvents(await eventsRes.json());
      if (agentsRes.ok) {
        const data = await agentsRes.json();
        setActiveTeams(data.activeTeams || []);
      }
      setLastRefresh(new Date().toLocaleTimeString());
    } catch {
      // Dashboard should never crash
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 10000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const handleAgentToggle = async (agentId: string, action: "activate" | "deactivate") => {
    setToggleLoading(agentId);
    try {
      const res = await fetch("/api/registry/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, action }),
      });
      if (res.ok) {
        const regRes = await fetch("/api/registry");
        if (regRes.ok) setRegistry(await regRes.json());
      }
    } catch {
      // silent
    }
    setToggleLoading(null);
  };

  const handleMcpToggle = async (name: string, enabled: boolean) => {
    setMcpToggleLoading(name);
    try {
      const res = await fetch("/api/mcp/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, enabled }),
      });
      if (res.ok) {
        const mcpRes = await fetch("/api/mcp");
        if (mcpRes.ok) {
          const data = await mcpRes.json();
          setMcpActive(data.active || data);
          setMcpDisabled(data.disabled || {});
        }
      }
    } catch {
      // silent
    }
    setMcpToggleLoading(null);
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--d-bg)" }}>
        <div className="text-center">
          <div className="text-xl mb-2" style={{ color: "var(--d-text)" }}>Loading Mission Control...</div>
          <div className="text-base" style={{ color: "var(--d-text-muted)" }}>Connecting to Claude Code ecosystem</div>
        </div>
      </div>
    );
  }

  const { metrics } = statsData;
  const mcpActiveCount = Object.keys(mcpActive).length;

  const renderView = () => {
    switch (activeView) {
      case "home":
        return (
          <HomeView
            statsData={statsData}
            registry={registry}
            mcpActiveCount={mcpActiveCount}
            onNavigate={setActiveView}
            events={events}
          />
        );
      case "agents":
        return (
          <AgentsView
            active={registry.agents.active}
            available={registry.agents.available}
            onToggle={handleAgentToggle}
            loading={toggleLoading}
            events={events}
          />
        );
      case "mcp":
        return (
          <McpView
            active={mcpActive}
            disabled={mcpDisabled}
            onToggle={handleMcpToggle}
            loading={mcpToggleLoading}
            events={events}
          />
        );
      case "skills":
        return <SkillsView skills={registry.skills} events={events} />;
      case "teams":
        return <TeamsView teams={registry.teams} activeTeams={activeTeams} events={events} />;
      case "analytics":
        return (
          <AnalyticsView
            metrics={metrics}
            registry={registry}
            mcpActiveCount={mcpActiveCount}
          />
        );
      case "live":
        return <LiveView />;
      case "infrastructure":
        return <InfrastructureView />;
      case "settings":
        return <SettingsView registry={registry} />;
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col" style={{ background: "var(--d-bg)", color: "var(--d-text)" }}>
      {/* Header */}
      <HeaderBar
        activeView={activeView}
        lastRefresh={lastRefresh}
        onRefresh={fetchAll}
      />

      {/* Body: Icon Rail + Content */}
      <div className="flex-1 flex overflow-hidden">
        <IconRail
          activeView={activeView}
          onNavigate={setActiveView}
          expanded={railExpanded}
          onToggle={() => setRailExpanded((p) => !p)}
        />
        <main className="flex-1 min-h-0 overflow-auto p-6">
          {renderView()}
        </main>
      </div>
    </div>
  );
}
