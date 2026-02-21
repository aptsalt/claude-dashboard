import { NextRequest, NextResponse } from "next/server";
import { toggleMcpServer } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, enabled } = body as { name: string; enabled: boolean };

  if (!name || typeof enabled !== "boolean") {
    return NextResponse.json({ error: "Missing name or enabled boolean" }, { status: 400 });
  }

  const result = toggleMcpServer(name, enabled);
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true, name, enabled });
}
