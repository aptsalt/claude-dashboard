import { spawn } from "node:child_process";
import { join } from "node:path";
import { expect, it } from "vitest";

it("speaks newline-delimited JSON-RPC over stdio", async () => {
  const server = spawn(process.execPath, [join(__dirname, "..", "mcp-server.js")]);
  let out = "";
  server.stdout.on("data", (chunk) => (out += chunk));
  server.stdin.end(
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n'
  );
  await new Promise((resolve) => server.on("close", resolve));

  const [init, list] = out.trim().split("\n").map((line) => JSON.parse(line));
  expect(init.result.serverInfo.name).toBe("claude-dashboard");
  expect(list.result.tools.map((t: { name: string }) => t.name)).toContain("dashboard_stats");
});
