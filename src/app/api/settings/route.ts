import { NextResponse } from "next/server";
import { getClaudeMd, getSettings } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const claudeMd = getClaudeMd();
  const settings = getSettings();
  return NextResponse.json({ claudeMd, settings });
}
