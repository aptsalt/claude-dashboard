import { NextResponse } from "next/server";
import { getSessionHistory } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getSessionHistory(30));
}
