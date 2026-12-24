"use client";

import { useEffect, useState, useCallback } from "react";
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
  session_start: "text-green-400",
  session_end: "text-red-400",
  tool_use: "text-cyan-400",
  tool_complete: "text-blue-400",
  tool_error: "text-red-500",
  prompt_submit: "text-violet-400",
  context_compact: "text-yellow-400",
};

export function LiveFeed() {
  const [events, setEvents] = useState<ClaudeEvent[]>([]);
  const [heartbeat, setHeartbeat] = useState(false);

  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/events");
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
        setHeartbeat(true);
        setTimeout(() => setHeartbeat(false), 300);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchEvents, 0);
    const interval = setInterval(fetchEvents, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [fetchEvents]);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden flex flex-col h-full">
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">Live Feed</h3>
          <div
            className={`w-2 h-2 rounded-full transition-colors ${
              heartbeat ? "bg-green-400" : "bg-green-600"
            }`}
          />
        </div>
        <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-xs">
          {events.length} events
        </Badge>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-0.5">
          {events.length === 0 ? (
            <p className="text-xs text-zinc-600 p-4 text-center">Waiting for events...</p>
          ) : (
            events.slice(0, 50).map((event, idx) => (
              <div
                key={`${event.receivedAt}-${idx}`}
                className="flex items-start gap-2 px-2 py-1.5 rounded hover:bg-zinc-800/50"
              >
                <span className="text-[10px] text-zinc-600 tabular-nums shrink-0 mt-0.5">
                  {new Date(event.receivedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                <span className={`text-[10px] font-mono shrink-0 ${eventColors[event.event] || "text-zinc-400"}`}>
                  {event.event}
                </span>
                {event.tool && (
                  <span className="text-[10px] text-zinc-500 truncate">{event.tool}</span>
                )}
                {event.message && (
                  <span className="text-[10px] text-zinc-500 truncate">{event.message}</span>
                )}
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
