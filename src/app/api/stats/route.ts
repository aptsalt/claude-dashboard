import { NextResponse } from "next/server";
import { getStatsCache, computeMetrics } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = getStatsCache();
  if (!stats) {
    return NextResponse.json({ error: "Stats cache not found" }, { status: 404 });
  }

  const metrics = computeMetrics(stats);

  return NextResponse.json({
    stats,
    metrics,
  });
}
