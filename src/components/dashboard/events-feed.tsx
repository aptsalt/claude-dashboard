"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ClaudeEvent {
  event: string;
  timestamp: string;
  tool?: string;
  message?: string;
  type?: string;
  receivedAt: number;
}

const eventColors: Record<string, string> = {
  session_start: "bg-green-500/20 text-green-400",
  session_end: "bg-red-500/20 text-red-400",
  tool_use: "bg-blue-500/20 text-blue-400",
  tool_complete: "bg-cyan-500/20 text-cyan-400",
  tool_error: "bg-red-500/20 text-red-400",
  prompt_submit: "bg-violet-500/20 text-violet-400",
  context_compact: "bg-yellow-500/20 text-yellow-400",
  sessionStart: "bg-green-500/20 text-green-400",
  sessionEnd: "bg-red-500/20 text-red-400",
  taskComplete: "bg-cyan-500/20 text-cyan-400",
  commandExecuting: "bg-blue-500/20 text-blue-400",
  fileCreated: "bg-emerald-500/20 text-emerald-400",
  fileModified: "bg-amber-500/20 text-amber-400",
  errorOccurred: "bg-red-500/20 text-red-400",
  info: "bg-zinc-500/20 text-zinc-400",
  compacting: "bg-yellow-500/20 text-yellow-400",
};

export function EventsFeed() {
  const [events, setEvents] = useState<ClaudeEvent[]>([]);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch("/api/events");
        if (res.ok) {
          const data = await res.json();
          setEvents(data);
        }
      } catch {
        // Silently fail — dashboard should never crash
      }
    };

    fetchEvents();
    const interval = setInterval(fetchEvents, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader>
        <CardTitle className="text-zinc-100 flex items-center gap-2">
          Live Events
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          {events.length === 0 ? (
            <p className="text-zinc-500 text-sm text-center py-8">
              No events yet. Events appear when Claude Code hooks fire.
            </p>
          ) : (
            <div className="space-y-2">
              {events.map((event, i) => (
                <div key={`${event.receivedAt}-${i}`} className="flex items-start gap-3 py-2 border-b border-zinc-800/50 last:border-0">
                  <Badge variant="outline" className={`text-xs shrink-0 ${eventColors[event.event] || eventColors[event.type || ""] || "bg-zinc-700 text-zinc-300"}`}>
                    {event.event || event.type}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    {event.message && <p className="text-sm text-zinc-300 truncate">{event.message}</p>}
                    {event.tool && <p className="text-xs text-zinc-500">Tool: {event.tool}</p>}
                  </div>
                  <span className="text-xs text-zinc-600 shrink-0">
                    {new Date(event.receivedAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
