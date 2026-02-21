import { NextResponse } from "next/server";
import { getAgents, getSkills, getTeamTemplates, getActiveTeams } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    agents: getAgents(),
    skills: getSkills(),
    teamTemplates: getTeamTemplates(),
    activeTeams: getActiveTeams(),
  });
}
