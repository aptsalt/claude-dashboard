import { NextResponse } from "next/server";
import { addEvent } from "@/lib/events-store";

// Receives audio hook events from Claude Code (existing hooks POST here)
export async function POST(request: Request) {
  try {
    const body = await request.json() as { message?: string; type?: string };
    addEvent({
      event: body.type || "speak",
      timestamp: new Date().toISOString(),
      message: body.message,
      type: body.type,
      receivedAt: Date.now(),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
