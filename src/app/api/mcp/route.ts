import { NextResponse } from "next/server";
import { getMcpServers, getDisabledMcpServers, publicMcpServers } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const active = publicMcpServers(getMcpServers());
  const disabled = publicMcpServers(getDisabledMcpServers());
  return NextResponse.json({ active, disabled });
}
