import { NextRequest, NextResponse } from "next/server";
import { addEvent, getEvents, getToolStats, type ClaudeEvent } from "@/lib/events-store";

export async function POST(request: Request) {
  try {
    const body = await request.json() as Partial<ClaudeEvent>;
    addEvent({
      event: body.event || "unknown",
      timestamp: body.timestamp || new Date().toISOString(),
      tool: body.tool,
      detail: body.detail,
      message: body.message,
      status: body.status,
      sessionId: body.sessionId,
      type: body.type,
      receivedAt: Date.now(),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true }); // Always 200 so hooks don't fail
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const view = searchParams.get("view");

  if (view === "stats") {
    return NextResponse.json({ toolStats: getToolStats() });
  }

  if (view === "toolstats") {
    return NextResponse.json(getToolStats());
  }

  const limit = Number(searchParams.get("limit")) || 100;
  return NextResponse.json(getEvents(limit));
}
