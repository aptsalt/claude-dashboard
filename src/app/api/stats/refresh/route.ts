import { NextResponse } from "next/server";
import { execSync } from "child_process";
import { existsSync, readFileSync } from "fs";
import { join } from "path";

export const dynamic = "force-dynamic";

export async function POST() {
  const HOME = process.env.HOME || process.env.USERPROFILE || "";
  const cachePath = join(HOME, ".claude", "stats-cache.json");

  try {
    // Try to run claude CLI to recompute stats
    execSync("claude stats --json > NUL 2>&1", {
      timeout: 30000,
      windowsHide: true,
      shell: "cmd.exe",
    });
  } catch {
    // claude CLI may not be in path or may fail — that's ok
  }

  // Read whatever stats-cache.json exists (may be freshly updated or old)
  if (existsSync(cachePath)) {
    const raw = readFileSync(cachePath, "utf-8");
    const stats = JSON.parse(raw);
    return NextResponse.json({ ok: true, lastComputedDate: stats.lastComputedDate });
  }

  return NextResponse.json({ ok: false, error: "No stats cache found" }, { status: 404 });
}
