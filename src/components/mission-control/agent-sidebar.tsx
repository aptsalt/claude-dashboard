"use client";

import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RegistryAgent {
  id: string;
  name: string;
  category: string;
  description: string;
  model: string;
  tools: string[];
  status: "active" | "available";
}

const modelColors: Record<string, string> = {
  opus: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  sonnet: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  haiku: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
};

function getModelColor(model: string): string {
  if (model.includes("opus")) return modelColors.opus;
  if (model.includes("sonnet")) return modelColors.sonnet;
  if (model.includes("haiku")) return modelColors.haiku;
  return "bg-zinc-500/20 text-zinc-300 border-zinc-500/30";
}

export function AgentSidebar({
  active,
  available,
  onToggle,
  loading,
}: {
  active: RegistryAgent[];
  available: RegistryAgent[];
  onToggle: (agentId: string, action: "activate" | "deactivate") => void;
  loading: string | null;
}) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"active" | "catalog">("active");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const cats = new Map<string, number>();
    for (const a of available) {
      cats.set(a.category, (cats.get(a.category) || 0) + 1);
    }
    return [...cats.entries()].sort((a, b) => b[1] - a[1]);
  }, [available]);

  const filteredAvailable = useMemo(() => {
    let list = available;
    if (selectedCategory) list = list.filter((a) => a.category === selectedCategory);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [available, search, selectedCategory]);

  const filteredActive = useMemo(() => {
    if (!search) return active;
    const q = search.toLowerCase();
    return active.filter(
      (a) => a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
    );
  }, [active, search]);

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-zinc-800">
        <div className="flex items-center gap-2 mb-2">
          <h2 className="text-sm font-semibold text-zinc-200">Agent Roster</h2>
          <Badge variant="secondary" className="bg-green-500/20 text-green-300 text-xs">
            {active.length} active
          </Badge>
          <Badge variant="secondary" className="bg-zinc-700/50 text-zinc-400 text-xs">
            {available.length} available
          </Badge>
        </div>
        <input
          type="text"
          placeholder="Search agents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-3 py-1.5 text-xs bg-zinc-800 border border-zinc-700 rounded text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-violet-500/50"
        />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800">
        <button
          onClick={() => setTab("active")}
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            tab === "active"
              ? "text-green-400 border-b-2 border-green-400 bg-green-500/5"
              : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Active ({filteredActive.length})
        </button>
        <button
          onClick={() => setTab("catalog")}
          className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
            tab === "catalog"
              ? "text-violet-400 border-b-2 border-violet-400 bg-violet-500/5"
              : "text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Catalog ({filteredAvailable.length})
        </button>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        {tab === "active" ? (
          <div className="p-2 space-y-1">
            {filteredActive.length === 0 ? (
              <p className="text-xs text-zinc-600 p-2 text-center">No active agents</p>
            ) : (
              filteredActive.map((agent) => (
                <AgentRow
                  key={agent.id}
                  agent={agent}
                  isActive
                  onToggle={() => onToggle(agent.id, "deactivate")}
                  isLoading={loading === agent.id}
                />
              ))
            )}
          </div>
        ) : (
          <div className="p-2">
            {/* Category filter */}
            <div className="flex flex-wrap gap-1 mb-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`px-2 py-0.5 text-[10px] rounded-full transition-colors ${
                  !selectedCategory
                    ? "bg-violet-500/20 text-violet-300"
                    : "bg-zinc-800 text-zinc-500 hover:text-zinc-300"
                }`}
              >
                All
              </button>
              {categories.slice(0, 12).map(([cat, count]) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
                  className={`px-2 py-0.5 text-[10px] rounded-full transition-colors ${
                    selectedCategory === cat
                      ? "bg-violet-500/20 text-violet-300"
                      : "bg-zinc-800 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {cat.split("/").pop()} ({count})
                </button>
              ))}
            </div>

            <div className="space-y-1">
              {filteredAvailable.length === 0 ? (
                <p className="text-xs text-zinc-600 p-2 text-center">No matching agents</p>
              ) : (
                filteredAvailable.map((agent) => (
                  <AgentRow
                    key={agent.id}
                    agent={agent}
                    isActive={false}
                    onToggle={() => onToggle(agent.id, "activate")}
                    isLoading={loading === agent.id}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

function AgentRow({
  agent,
  isActive,
  onToggle,
  isLoading,
}: {
  agent: RegistryAgent;
  isActive: boolean;
  onToggle: () => void;
  isLoading: boolean;
}) {
  return (
    <div
      className={`group flex items-start gap-2 p-2 rounded-md border transition-colors ${
        isActive
          ? "bg-green-500/5 border-green-500/20 hover:border-green-500/40"
          : "bg-zinc-800/30 border-zinc-700/30 hover:border-zinc-600/50"
      }`}
    >
      {/* Status dot */}
      <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${isActive ? "bg-green-500" : "bg-zinc-600"}`} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-200 truncate">{agent.name}</span>
          <Badge variant="outline" className={`text-[9px] px-1 py-0 ${getModelColor(agent.model)}`}>
            {agent.model}
          </Badge>
        </div>
        <p className="text-[10px] text-zinc-500 line-clamp-1 mt-0.5">{agent.description}</p>
        <span className="text-[9px] text-zinc-600">{agent.category}</span>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        disabled={isLoading}
        className={`shrink-0 px-2 py-1 text-[10px] font-medium rounded transition-all ${
          isLoading
            ? "bg-zinc-700 text-zinc-500 cursor-not-allowed"
            : isActive
            ? "bg-red-500/10 text-red-400 hover:bg-red-500/20 opacity-0 group-hover:opacity-100"
            : "bg-green-500/10 text-green-400 hover:bg-green-500/20"
        }`}
      >
        {isLoading ? "..." : isActive ? "Off" : "On"}
      </button>
    </div>
  );
}
