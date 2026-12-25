import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The data layer resolves paths from HOME at import time, so point it at a
// throwaway directory first. Nothing here touches the real ~/.claude.
const home = mkdtempSync(join(tmpdir(), "dash-"));
const claude = join(home, ".claude");
const realHome = process.env.HOME;
let data: typeof import("../src/lib/claude-data");

beforeAll(async () => {
  process.env.HOME = home;
  mkdirSync(join(claude, "agents"), { recursive: true });
  data = await import("../src/lib/claude-data");
});

afterAll(() => {
  process.env.HOME = realHome;
  rmSync(home, { recursive: true, force: true });
});

describe("computeMetrics", () => {
  it("prices each token class and computes the cache hit rate", () => {
    const million = 1_000_000;
    const metrics = data.computeMetrics({
      version: 1,
      lastComputedDate: "",
      dailyActivity: [{ date: "2026-01-01", messageCount: 10, sessionCount: 2, toolCallCount: 7 }],
      dailyModelTokens: [],
      modelUsage: {
        "claude-opus-4-6": {
          inputTokens: million, outputTokens: million,
          cacheReadInputTokens: 3 * million, cacheCreationInputTokens: million,
          webSearchRequests: 0, costUSD: 0,
        },
        "unknown-model": {
          inputTokens: million, outputTokens: million,
          cacheReadInputTokens: 0, cacheCreationInputTokens: 0,
          webSearchRequests: 0, costUSD: 0,
        },
      },
      totalSessions: 2,
      totalMessages: 10,
      longestSession: { sessionId: "", duration: 0, messageCount: 0, timestamp: "" },
      firstSessionDate: "2026-01-01",
      hourCounts: { "9": 1, "14": 3 },
    });
    // 5 input + 25 output + 3 * 0.50 cache read + 6.25 cache write
    expect(metrics.estimatedCostUSD).toBe("37.75");
    expect(metrics.opusCacheHitRate).toBe("75.0");
    expect(metrics.peakHour).toBe("14:00");
    expect(metrics.avgMessagesPerSession).toBe(5);
    expect(metrics.totalToolCalls).toBe(7);
  });
});

describe("publicMcpServers", () => {
  it("drops env, args, headers and URL credentials", () => {
    const servers = data.publicMcpServers({
      local: { type: "stdio", command: "npx", args: ["--key=SECRET"], env: { TOKEN: "SECRET" } },
      remote: { type: "http", url: "https://user:SECRET@example.com/mcp?apiKey=SECRET" },
    });
    expect(JSON.stringify(servers)).not.toContain("SECRET");
    expect(servers.remote.url).toBe("https://example.com/mcp");
    expect(servers.local.command).toBe("npx");
  });
});

describe("toggleMcpServer", () => {
  const config = join(home, ".claude.json");

  it("moves a server between active and disabled and keeps other keys", () => {
    writeFileSync(config, JSON.stringify({ other: 1, mcpServers: { a: { command: "x" } } }));
    expect(data.toggleMcpServer("a", false).success).toBe(true);
    expect(data.getMcpServers()).toEqual({});
    expect(data.getDisabledMcpServers()).toHaveProperty("a");
    expect(data.toggleMcpServer("a", true).success).toBe(true);
    expect(data.getMcpServers()).toHaveProperty("a");
    expect(JSON.parse(readFileSync(config, "utf-8")).other).toBe(1);
  });

  it("leaves an unparsable config file untouched", () => {
    writeFileSync(config, "{ broken");
    expect(data.toggleMcpServer("a", false).success).toBe(false);
    expect(readFileSync(config, "utf-8")).toBe("{ broken");
  });
});

describe("agent activation", () => {
  it("moves a deactivated agent aside and can restore it", () => {
    const file = join(claude, "agents", "reviewer.md");
    const parked = join(claude, "agents-disabled", "reviewer.md");
    writeFileSync(file, "---\nname: reviewer\n---\nbody");
    const agent = {
      id: "reviewer", name: "reviewer", category: "c", description: "", model: "m",
      tools: [], status: "active", source: join(claude, "agents"), filename: "reviewer.md",
    };
    writeFileSync(
      join(claude, "agent-registry.json"),
      JSON.stringify({ agents: { active: [agent], available: [] } })
    );

    expect(data.deactivateAgent("reviewer")).toEqual({ success: true });
    expect(existsSync(file)).toBe(false);
    expect(readFileSync(parked, "utf-8")).toContain("body");

    expect(data.activateAgent("reviewer")).toEqual({ success: true });
    expect(readFileSync(file, "utf-8")).toContain("body");
    expect(existsSync(parked)).toBe(false);
  });
});
