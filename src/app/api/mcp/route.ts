import { NextResponse } from "next/server";
import { getMcpServers, getDisabledMcpServers } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const active = getMcpServers();
  const disabled = getDisabledMcpServers();
  return NextResponse.json({ active, disabled });
}
