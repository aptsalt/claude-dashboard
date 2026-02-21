"use client";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface McpServer {
  type: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
}

export function McpRoster({
  active,
  disabled,
  onToggle,
  loading,
}: {
  active: Record<string, McpServer>;
  disabled: Record<string, McpServer>;
  onToggle: (name: string, enabled: boolean) => void;
  loading: string | null;
}) {
  const activeEntries = Object.entries(active);
  const disabledEntries = Object.entries(disabled);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
      <div className="p-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">MCP Servers</h3>
          <Badge variant="secondary" className="bg-green-500/20 text-green-300 text-xs">
            {activeEntries.length} on
          </Badge>
          {disabledEntries.length > 0 && (
            <Badge variant="secondary" className="bg-zinc-700/50 text-zinc-400 text-xs">
              {disabledEntries.length} off
            </Badge>
          )}
        </div>
      </div>

      <ScrollArea className="max-h-[300px]">
        <div className="p-2 space-y-1">
          {activeEntries.map(([name, server]) => (
            <McpRow
              key={name}
              name={name}
              server={server}
              isActive
              onToggle={() => onToggle(name, false)}
              isLoading={loading === name}
            />
          ))}
          {disabledEntries.map(([name, server]) => (
            <McpRow
              key={name}
              name={name}
              server={server}
              isActive={false}
              onToggle={() => onToggle(name, true)}
              isLoading={loading === name}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function McpRow({
  name,
  server,
  isActive,
  onToggle,
  isLoading,
}: {
  name: string;
  server: McpServer;
  isActive: boolean;
  onToggle: () => void;
  isLoading: boolean;
}) {
  return (
    <div
      className={`group flex items-center gap-2 p-2 rounded-md border transition-colors ${
        isActive
          ? "bg-green-500/5 border-green-500/20"
          : "bg-zinc-800/30 border-zinc-700/30 opacity-60"
      }`}
    >
      <div className={`w-2 h-2 rounded-full shrink-0 ${isActive ? "bg-green-500" : "bg-zinc-600"}`} />
      <div className="flex-1 min-w-0">
        <span className="text-xs font-medium text-zinc-200">{name}</span>
        <p className="text-[10px] text-zinc-500 truncate">
          {server.type === "http" ? server.url : server.command}
        </p>
      </div>
      <Badge variant="outline" className="text-[9px] border-zinc-700 text-zinc-500">
        {server.type}
      </Badge>
      <button
        onClick={onToggle}
        disabled={isLoading}
        className={`shrink-0 w-8 h-4 rounded-full transition-colors relative ${
          isLoading
            ? "bg-zinc-700 cursor-not-allowed"
            : isActive
            ? "bg-green-500"
            : "bg-zinc-600 hover:bg-zinc-500"
        }`}
      >
        <span
          className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
            isActive ? "left-4" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}
