import { NextResponse } from "next/server";
import { getAgentRegistry } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const registry = getAgentRegistry();
  if (!registry) {
    return NextResponse.json({ error: "Registry not found. Run: npx tsx scripts/build-registry.ts" }, { status: 404 });
  }
  return NextResponse.json(registry);
}
