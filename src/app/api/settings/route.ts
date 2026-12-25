import { NextResponse } from "next/server";
import { getClaudeMd } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  // settings.json is deliberately not returned: it can hold API keys in its env block.
  return NextResponse.json({ claudeMd: getClaudeMd() });
}
