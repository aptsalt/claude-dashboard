"use client";

import { useState } from "react";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { ModelUsageChart } from "@/components/dashboard/model-usage-chart";
import { HourHeatmap } from "@/components/dashboard/hour-heatmap";
import { ToolDistributionChart } from "@/components/charts/tool-distribution-chart";
import { CostBreakdownChart } from "@/components/charts/cost-breakdown-chart";
import { SessionPatternChart } from "@/components/charts/session-pattern-chart";
import { EcosystemViz } from "./ecosystem-viz";
import type { StatsData, AgentRegistry, ViewType, ClaudeEvent } from "@/lib/types";

type HomeTab = "ecosystem" | "dashboard";

export function HomeView({
  statsData,
  registry,
  mcpActiveCount,
  onNavigate,
  events,
}: {
  statsData: StatsData;
  registry: AgentRegistry;
  mcpActiveCount: number;
  onNavigate: (view: ViewType) => void;
  events: ClaudeEvent[];
}) {
  const [activeTab, setActiveTab] = useState<HomeTab>("ecosystem");
  const { stats, metrics } = statsData;
  const todayActivity = stats.dailyActivity[stats.dailyActivity.length - 1];

  return (
    <div className="h-full flex flex-col animate-fadeIn">
      {/* Tab bar + inline stats */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        {/* Tabs */}
        <div
          className="flex items-center gap-1 rounded-lg p-1"
          style={{ backgroundColor: "var(--d-sidebar)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
        >
          <button
            onClick={() => setActiveTab("ecosystem")}
            className="px-5 py-2 rounded-md text-base font-medium transition-all"
            style={
              activeTab === "ecosystem"
                ? { backgroundColor: "var(--d-active-bg)", color: "var(--d-accent)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-active-border)" }
                : { color: "var(--d-text-muted)", borderWidth: 1, borderStyle: "solid", borderColor: "transparent" }
            }
          >
            Ecosystem
          </button>
          <button
            onClick={() => setActiveTab("dashboard")}
            className="px-5 py-2 rounded-md text-base font-medium transition-all"
            style={
              activeTab === "dashboard"
                ? { backgroundColor: "var(--d-active-bg)", color: "var(--d-accent)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-active-border)" }
                : { color: "var(--d-text-muted)", borderWidth: 1, borderStyle: "solid", borderColor: "transparent" }
            }
          >
            Dashboard
          </button>
        </div>

        {/* Inline stat badges */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="text-sm uppercase tracking-wider" style={{ color: "var(--d-text-muted)" }}>Cost</span>
            <span className="text-base font-bold tabular-nums" style={{ color: "var(--d-warning)" }}>${metrics.estimatedCostUSD}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm uppercase tracking-wider" style={{ color: "var(--d-text-muted)" }}>Agents</span>
            <span className="text-base font-bold tabular-nums" style={{ color: "var(--d-success)" }}>{registry.agents.active.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm uppercase tracking-wider" style={{ color: "var(--d-text-muted)" }}>MCP</span>
            <span className="text-base font-bold tabular-nums" style={{ color: "var(--d-success)" }}>{mcpActiveCount}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm uppercase tracking-wider" style={{ color: "var(--d-text-muted)" }}>Cache</span>
            <span className="text-base font-bold tabular-nums" style={{ color: "var(--d-info)" }}>{metrics.opusCacheHitRate}%</span>
          </div>
        </div>
      </div>

      {/* Ecosystem Tab */}
      {activeTab === "ecosystem" && (
        <div
          className="flex-1 min-h-0 rounded-xl overflow-hidden"
          style={{ borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
        >
          <EcosystemViz
            registry={registry}
            events={events}
            statsData={statsData}
            mcpActiveCount={mcpActiveCount}
          />
        </div>
      )}

      {/* Dashboard Tab */}
      {activeTab === "dashboard" && (
        <div className="flex-1 min-h-0 overflow-auto space-y-5">
          {/* Row 1: Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <StatCard title="Sessions" value={metrics.totalSessions.toLocaleString()} />
            <StatCard title="Messages" value={metrics.totalMessages.toLocaleString()} />
            <StatCard title="Tool Calls" value={metrics.totalToolCalls.toLocaleString()} accentColor="cyan" />
            <StatCard title="Today" value={todayActivity?.messageCount?.toLocaleString() || "0"} subtitle="messages" accentColor="green" />
            <StatCard title="Cost" value={`$${metrics.estimatedCostUSD}`} subtitle="estimated" accentColor="amber" />
            <StatCard title="Active" value={`${registry.agents.active.length} / ${mcpActiveCount}`} subtitle="agents / MCP" accentColor="green" />
          </div>

          {/* Row 2: 3 new charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div
              className="rounded-xl p-5"
              style={{ backgroundColor: "var(--d-card)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--d-danger)" }} />
                <h3 className="text-base font-medium" style={{ color: "var(--d-text)" }}>Tool Distribution</h3>
              </div>
              <ToolDistributionChart />
            </div>
            <div
              className="rounded-xl p-5"
              style={{ backgroundColor: "var(--d-card)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--d-warning)" }} />
                <h3 className="text-base font-medium" style={{ color: "var(--d-text)" }}>Daily Cost Breakdown</h3>
              </div>
              <CostBreakdownChart dailyModelTokens={stats.dailyModelTokens} />
            </div>
            <div
              className="rounded-xl p-5"
              style={{ backgroundColor: "var(--d-card)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--d-success)" }} />
                <h3 className="text-base font-medium" style={{ color: "var(--d-text)" }}>Session Patterns</h3>
              </div>
              <SessionPatternChart data={stats.dailyActivity} />
            </div>
          </div>

          {/* Row 3: Activity chart (full width) */}
          <div
            className="rounded-xl p-5"
            style={{ backgroundColor: "var(--d-card)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--d-accent)" }} />
              <h3 className="text-base font-medium" style={{ color: "var(--d-text)" }}>Daily Activity</h3>
            </div>
            <ActivityChart data={stats.dailyActivity} />
          </div>

          {/* Row 4: Model usage + Hour heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div
              className="lg:col-span-2 rounded-xl p-5"
              style={{ backgroundColor: "var(--d-card)", borderWidth: 1, borderStyle: "solid", borderColor: "var(--d-border)" }}
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--d-accent)" }} />
                <h3 className="text-base font-medium" style={{ color: "var(--d-text)" }}>Model Token Usage</h3>
              </div>
              <ModelUsageChart data={stats.dailyModelTokens} />
            </div>
            <HourHeatmap hourCounts={stats.hourCounts} />
          </div>
        </div>
      )}
    </div>
  );
}
