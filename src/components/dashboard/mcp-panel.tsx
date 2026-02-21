"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface McpServer {
  type: "stdio" | "http";
  command?: string;
  args?: string[];
  url?: string;
}

export function McpPanel({ servers }: { servers: Record<string, McpServer> }) {
  const entries = Object.entries(servers);

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader>
        <CardTitle className="text-zinc-100 flex items-center gap-2">
          MCP Servers
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">{entries.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {entries.map(([name, server]) => (
            <div key={name} className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <div>
                  <span className="text-sm font-medium text-zinc-200">{name}</span>
                  <p className="text-xs text-zinc-500">
                    {server.type === "http" ? server.url : `${server.command} ${(server.args || []).join(" ")}`}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
                {server.type}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
