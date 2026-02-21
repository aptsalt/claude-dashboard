import { NextRequest, NextResponse } from "next/server";
import { activateAgent, deactivateAgent } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { agentId, action } = body as { agentId: string; action: "activate" | "deactivate" };

  if (!agentId || !action) {
    return NextResponse.json({ error: "Missing agentId or action" }, { status: 400 });
  }

  const result = action === "activate" ? activateAgent(agentId) : deactivateAgent(agentId);
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true, agentId, action });
}
