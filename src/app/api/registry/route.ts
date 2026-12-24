import { NextResponse } from "next/server";
import { getAgentRegistry } from "@/lib/claude-data";
import type { AgentRegistry } from "@/lib/claude-data";

export const dynamic = "force-dynamic";

// No agent-registry.json yet (scripts/build-registry.ts not run) is a normal first-run state.
const EMPTY_REGISTRY: AgentRegistry = {
  version: 1,
  generatedAt: "",
  agents: { active: [], available: [], totalCount: 0 },
  skills: [],
  teams: [],
  categories: [],
};

export async function GET() {
  return NextResponse.json(getAgentRegistry() ?? EMPTY_REGISTRY);
}
