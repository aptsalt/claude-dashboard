#!/usr/bin/env node
// Dashboard MCP Server — exposes dashboard data as tools for Claude Code sessions
// Pattern: MCP as Universal Agent Interface (rUv Pattern 1)
// Usage: Add to .claude.json mcpServers as stdio server

const http = require("http");
const readline = require("readline");

const DASHBOARD_URL = "http://localhost:3457";

// JSON-RPC message handling
let messageId = 0;
const pendingRequests = new Map();

function send(msg) {
  const json = JSON.stringify(msg);
  process.stdout.write(`Content-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}`);
}

function sendResult(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function sendError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function fetchDashboard(path) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${DASHBOARD_URL}${path}`, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(data);
        }
      });
    });
    req.on("error", reject);
    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error("timeout"));
    });
  });
}

const TOOLS = [
  {
    name: "dashboard_stats",
    description:
      "Get current dashboard stats: total sessions, messages, tool calls, costs, cache hit rates, and daily activity summary",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "dashboard_events",
    description:
      "Get recent events from the dashboard live feed. Shows tool names, details, timestamps, and status",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Number of recent events to return (default 20)",
        },
        filter: {
          type: "string",
          description:
            "Filter by event type: tool_complete, tool_use, tool_error, session_start, session_end, prompt_submit",
        },
      },
    },
  },
  {
    name: "dashboard_agents",
    description:
      "Get list of active and available agents with their models, categories, and descriptions",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "dashboard_mcp",
    description: "Get active and disabled MCP servers",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "dashboard_tool_stats",
    description:
      "Get tool usage statistics: which tools are used most, error rates per tool",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "dashboard_receipts",
    description: "Get receipt log entries for a given date (Obsidian-compatible markdown)",
    inputSchema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description: "Date in YYYY-MM-DD format (defaults to today)",
        },
      },
    },
  },
];

async function handleToolCall(name, args) {
  switch (name) {
    case "dashboard_stats": {
      const stats = await fetchDashboard("/api/stats");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                totalSessions: stats.metrics?.totalSessions,
                totalMessages: stats.metrics?.totalMessages,
                totalToolCalls: stats.metrics?.totalToolCalls,
                estimatedCost: stats.metrics?.estimatedCostUSD,
                opusCacheHitRate: stats.metrics?.opusCacheHitRate,
                sonnetCacheHitRate: stats.metrics?.sonnetCacheHitRate,
                avgMessagesPerSession: stats.metrics?.avgMessagesPerSession,
                peakHour: stats.metrics?.peakHour,
                recentDays: stats.stats?.dailyActivity?.slice(-5),
              },
              null,
              2
            ),
          },
        ],
      };
    }
    case "dashboard_events": {
      const limit = args?.limit || 20;
      let events = await fetchDashboard(`/api/events?limit=${limit}`);
      if (args?.filter) {
        events = events.filter((e) => e.event === args.filter);
      }
      const summary = events.map((e) => ({
        event: e.event,
        tool: e.tool || null,
        detail: e.detail || e.message || null,
        status: e.status || null,
        time: new Date(e.receivedAt).toLocaleTimeString(),
      }));
      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    }
    case "dashboard_agents": {
      const registry = await fetchDashboard("/api/registry");
      const agents = {
        active: registry.agents?.active?.map((a) => ({
          name: a.name,
          model: a.model,
          category: a.category,
        })),
        available: registry.agents?.available?.map((a) => ({
          name: a.name,
          model: a.model,
          category: a.category,
        })),
        totalSkills: registry.skills?.length,
        totalTeams: registry.teams?.length,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(agents, null, 2) }],
      };
    }
    case "dashboard_mcp": {
      const mcp = await fetchDashboard("/api/mcp");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                active: Object.keys(mcp.active || mcp),
                disabled: Object.keys(mcp.disabled || {}),
              },
              null,
              2
            ),
          },
        ],
      };
    }
    case "dashboard_tool_stats": {
      const data = await fetchDashboard("/api/events?view=stats");
      return {
        content: [{ type: "text", text: JSON.stringify(data.toolStats, null, 2) }],
      };
    }
    case "dashboard_receipts": {
      const date = args?.date || new Date().toISOString().slice(0, 10);
      const receipts = await fetchDashboard(`/api/receipts?date=${date}`);
      return {
        content: [
          {
            type: "text",
            text: typeof receipts === "string" ? receipts : JSON.stringify(receipts),
          },
        ],
      };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleMessage(msg) {
  if (msg.method === "initialize") {
    sendResult(msg.id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: {
        name: "claude-dashboard",
        version: "1.0.0",
      },
    });
  } else if (msg.method === "notifications/initialized") {
    // no-op
  } else if (msg.method === "tools/list") {
    sendResult(msg.id, { tools: TOOLS });
  } else if (msg.method === "tools/call") {
    try {
      const result = await handleToolCall(msg.params.name, msg.params.arguments);
      sendResult(msg.id, result);
    } catch (err) {
      sendResult(msg.id, {
        content: [{ type: "text", text: `Error: ${err.message}` }],
        isError: true,
      });
    }
  } else if (msg.method === "ping") {
    sendResult(msg.id, {});
  } else {
    if (msg.id) {
      sendError(msg.id, -32601, `Method not found: ${msg.method}`);
    }
  }
}

// Read JSON-RPC messages from stdin using Content-Length header
let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  while (true) {
    const headerEnd = buffer.indexOf("\r\n\r\n");
    if (headerEnd === -1) break;
    const header = buffer.slice(0, headerEnd);
    const match = header.match(/Content-Length: (\d+)/i);
    if (!match) {
      buffer = buffer.slice(headerEnd + 4);
      continue;
    }
    const contentLength = parseInt(match[1], 10);
    const bodyStart = headerEnd + 4;
    if (buffer.length < bodyStart + contentLength) break;
    const body = buffer.slice(bodyStart, bodyStart + contentLength);
    buffer = buffer.slice(bodyStart + contentLength);
    try {
      const msg = JSON.parse(body);
      handleMessage(msg).catch(() => {});
    } catch {}
  }
});

process.stdin.on("end", () => process.exit(0));
process.stderr.write("Dashboard MCP server started\n");
