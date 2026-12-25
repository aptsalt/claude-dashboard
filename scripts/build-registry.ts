import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from "fs";
import { join, basename } from "path";

const HOME = process.env.HOME || process.env.USERPROFILE || "";
const CLAUDE_DIR = join(HOME, ".claude");
const ZOOM_AGENTS = join(HOME, "Documents", "Zoom", ".claude", "agents");
const ACTIVE_AGENTS = join(CLAUDE_DIR, "agents");
const DISABLED_AGENTS = join(CLAUDE_DIR, "agents-disabled");
const COMMANDS_DIR = join(CLAUDE_DIR, "commands");
const TEMPLATES_DIR = join(CLAUDE_DIR, "team-templates");
const OUTPUT = join(CLAUDE_DIR, "agent-registry.json");

interface AgentEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  model: string;
  tools: string[];
  status: "active" | "available";
  source: string;
  filename: string;
}

interface SkillEntry {
  id: string;
  name: string;
  description: string;
  status: "active" | "available";
  source: string;
}

interface TeamEntry {
  name: string;
  description: string;
  members: { name: string; model: string; role: string }[];
}

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      result[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return result;
}

function categorizeAgent(name: string): string {
  const n = name.toLowerCase();
  if (/frontend|react|vue|angular|svelte|css|html|ui-ux|tailwind|astro|next/.test(n)) return "engineering/frontend";
  if (/backend|api|express|fastapi|django|flask|gin|fiber|fastify|nest|rails|spring|grpc/.test(n)) return "engineering/backend";
  if (/fullstack/.test(n)) return "engineering/fullstack";
  if (/devops|docker|k8s|kubernetes|ansible|terraform|ci|cd|deployment|helm|circleci|github-actions|gitlab/.test(n)) return "engineering/devops";
  if (/database|postgres|mysql|mongo|redis|cassandra|dynamodb|cockroach|sqlite|typeorm|prisma|flyway|elasticsearch|neo4j/.test(n)) return "engineering/database";
  if (/test|vitest|jest|cypress|playwright|jasmine|ava|testcafe|mocha/.test(n)) return "engineering/testing";
  if (/security|auth0|compliance|penetration/.test(n)) return "engineering/security";
  if (/performance|optimization|profil/.test(n)) return "engineering/performance";
  if (/debug|error-detective|troubleshoot/.test(n)) return "engineering/debugging";
  if (/architect|system-design/.test(n)) return "engineering/architecture";
  if (/mobile|ios|android|flutter|react-native|expo/.test(n)) return "engineering/mobile";
  if (/cloud|aws|gcp|azure/.test(n)) return "engineering/cloud";
  if (/data-scien|ml|machine-learn|tensor|pytorch|hugging/.test(n)) return "data/ml";
  if (/data-engineer|data-anal|analytics/.test(n)) return "data/analytics";
  if (/business|analyst/.test(n)) return "strategy/analysis";
  if (/content|marketer|seo|copywriting|blog/.test(n)) return "marketing/content";
  if (/customer|support/.test(n)) return "operations/support";
  if (/doc|technical-writ/.test(n)) return "content/documentation";
  if (/review|refactor|quality|lint/.test(n)) return "engineering/quality";
  if (/build|webpack|vite|turbo|monorepo/.test(n)) return "engineering/tooling";
  if (/incident|sre|chaos/.test(n)) return "engineering/reliability";
  if (/cli|terminal/.test(n)) return "engineering/cli";
  if (/vector|rag|embedding/.test(n)) return "data/ai";
  if (/websocket|graphql|rest/.test(n)) return "engineering/api";
  if (/git|workflow|dependency/.test(n)) return "engineering/workflow";
  // Genius agents
  if (/einstein|newton|tesla|turing|hawking|darwin|feynman|galileo|archimedes|curie|pasteur|mendel|maxwell|mcclintock|franklin/.test(n)) return "research/genius";
  if (/socrates|plato|aristotle|confucius|kant|sartre|beauvoir|arendt|dewey/.test(n)) return "research/philosophy";
  if (/shakespeare|mozart|beethoven|bach|picasso|van-gogh|michelangelo|kahlo|okeefe|ellington|graham/.test(n)) return "creative/arts";
  if (/churchill|adams/.test(n)) return "content/writing";
  if (/da-vinci/.test(n)) return "research/genius";
  return "engineering/general";
}

function modelForCategory(category: string): string {
  if (category.includes("architecture") || category.includes("security") || category.includes("genius") || category.includes("strategy")) return "opus";
  if (category.includes("haiku") || category.includes("exploration")) return "haiku";
  if (category.startsWith("research/philosophy") || category.startsWith("creative/")) return "haiku";
  return "sonnet";
}

function scanAgents(dir: string, status: "active" | "available"): AgentEntry[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(f => f.endsWith(".md") && !f.includes("guide"))
    .map(filename => {
      const content = readFileSync(join(dir, filename), "utf-8");
      const fm = parseFrontmatter(content);
      const name = fm.name || filename.replace(".md", "").replace(/^claude-/, "");
      const category = categorizeAgent(filename);
      return {
        id: filename.replace(".md", ""),
        name,
        category,
        description: fm.description || extractFirstSentence(content),
        model: fm.model || modelForCategory(category),
        tools: fm.tools ? fm.tools.split(",").map(t => t.trim()) : ["Read", "Glob", "Grep"],
        status,
        source: dir,
        filename,
      };
    });
}

function extractFirstSentence(content: string): string {
  const withoutFrontmatter = content.replace(/^---[\s\S]*?---\n*/, "");
  const lines = withoutFrontmatter.split("\n").filter(l => l.trim() && !l.startsWith("#"));
  const first = lines[0] || "";
  return first.slice(0, 120).trim();
}

function scanSkills(dir: string): SkillEntry[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(f => f.endsWith(".md"))
    .map(filename => {
      const content = readFileSync(join(dir, filename), "utf-8");
      const fm = parseFrontmatter(content);
      return {
        id: filename.replace(".md", ""),
        name: fm.name || filename.replace(".md", ""),
        description: fm.description || "",
        status: "active" as const,
        source: dir,
      };
    });
}

function scanTeams(dir: string): TeamEntry[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(f => f.endsWith(".json"))
    .map(filename => {
      const data = JSON.parse(readFileSync(join(dir, filename), "utf-8"));
      return {
        name: data.name || filename.replace(".json", ""),
        description: data.description || "",
        members: data.members || [],
      };
    });
}

// Build registry
const activeAgents = scanAgents(ACTIVE_AGENTS, "active");
const availableAgents = [
  ...scanAgents(DISABLED_AGENTS, "available"),
  ...scanAgents(ZOOM_AGENTS, "available"),
];
const skills = scanSkills(COMMANDS_DIR);
const teams = scanTeams(TEMPLATES_DIR);

// Deduplicate: if an agent is in both active and available, keep active
const activeIds = new Set(activeAgents.map(a => a.id));
const dedupedAvailable = availableAgents.filter(
  (a, i) => !activeIds.has(a.id) && availableAgents.findIndex(b => b.id === a.id) === i
);

const registry = {
  version: 1,
  generatedAt: new Date().toISOString(),
  agents: {
    active: activeAgents,
    available: dedupedAvailable,
    totalCount: activeAgents.length + dedupedAvailable.length,
  },
  skills,
  teams,
  categories: [...new Set([...activeAgents, ...dedupedAvailable].map(a => a.category))].sort(),
};

mkdirSync(CLAUDE_DIR, { recursive: true });
writeFileSync(OUTPUT, JSON.stringify(registry, null, 2));
console.log(`Registry built: ${registry.agents.totalCount} agents, ${skills.length} skills, ${teams.length} teams`);
console.log(`Categories: ${registry.categories.length}`);
console.log(`Active: ${activeAgents.length}, Available: ${dedupedAvailable.length}`);
