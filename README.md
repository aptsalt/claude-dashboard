# Claude Code Mission Control

Real-time dashboard for monitoring and managing the Claude Code ecosystem — agents, MCP servers, skills, teams, and usage analytics.

![Ecosystem Visualization — Light](docs/screenshots/01-ecosystem-light.png)

## Features

- **Ecosystem Visualization** — Canvas-based 3D vector space showing all agents, MCP servers, skills, and teams as interactive nodes. Active entities spread outward with glow effects; inactive cluster at center with breathing animations.
- **Dashboard Charts** — Tool distribution (donut), daily cost breakdown (stacked bar), session patterns (composed), daily activity (area), model token usage (stacked area), and hour-of-day heatmap. All charts feature themed tooltips with proper contrast in both light and dark modes.
- **Agent Roster** — Kanban board with Inactive/Active/Working/Done columns. Activate or deactivate agents. Live event feed shows recent tool calls per agent.
- **MCP Servers** — Toggle MCP servers on/off. See active connections, transport type (stdio/http), and recent tool invocations.
- **Skills & Commands** — Browse all registered slash commands with descriptions.
- **Team Templates** — View team configurations with member roles. Track active team instances.
- **Analytics** — Token optimization breakdown (Opus vs Sonnet costs), cache hit rates, ecosystem health metrics, configuration summary.
- **Live Feed** — Real-time event stream with filters by event type (START, END, EXEC, DONE, ERROR, PROMPT, COMPACT).
- **Settings** — System configuration overview and CLAUDE.md viewer.
- **Light/Dark Theme** — Toggle between a warm cream Claude.ai-inspired light theme and a dark theme.

## Screenshots

### Light Theme
| Ecosystem | Dashboard |
|-----------|-----------|
| ![](docs/screenshots/01-ecosystem-light.png) | ![](docs/screenshots/02-dashboard-light.png) |

### Dark Theme
| Ecosystem | Dashboard |
|-----------|-----------|
| ![](docs/screenshots/04-ecosystem-dark.png) | ![](docs/screenshots/03-dashboard-dark.png) |

| Agents | MCP Servers |
|--------|-------------|
| ![](docs/screenshots/05-agents-dark.png) | ![](docs/screenshots/06-mcp-dark.png) |

| Skills | Teams |
|--------|-------|
| ![](docs/screenshots/07-skills-dark.png) | ![](docs/screenshots/08-teams-dark.png) |

| Analytics | Live Feed |
|-----------|-----------|
| ![](docs/screenshots/09-analytics-dark.png) | ![](docs/screenshots/10-live-feed-dark.png) |

| Settings |
|----------|
| ![](docs/screenshots/11-settings-dark.png) |

## Stack

- **Next.js 16** — App Router, server components for API routes
- **React 19** — Client-side rendering with hooks
- **Tailwind CSS v4** — Styling with CSS custom properties for theming
- **Recharts** — Chart components
- **Lucide React** — Icons
- **shadcn/ui** — UI primitives

## How It Works

```
Claude Code Hooks → POST /api/events → events-store.ts (in-memory, max 500)
                                         ↓
                                    auto-receipt → ~/.claude/receipts/YYYY-MM-DD.md
                                         ↓
page.tsx fetchAll() every 10s:
  ├─ GET /api/registry → AgentRegistry (agents, skills, teams)
  ├─ GET /api/mcp → active + disabled MCP servers
  ├─ GET /api/stats → StatsData + Metrics
  ├─ GET /api/events → ClaudeEvent[] (last 100)
  └─ GET /api/agents → activeTeams[]
```

The dashboard reads from `~/.claude/` directory structures:
- `stats-cache.json` — Aggregated usage statistics
- `.claude.json` — MCP server configuration
- `agents/` — Agent YAML definitions
- `commands/` — Skill/command definitions
- `teams/` — Team template configs
- `receipts/` — Auto-generated daily receipt logs (Obsidian-compatible)

## Setup

```bash
# Install dependencies
npm install

# Run dev server (port 3457)
npm run dev

# Production build
npm run build && npm start
```

The dashboard expects Claude Code hooks to POST events to `http://localhost:3457/api/events`. Configure hooks in your Claude Code settings to point to this endpoint.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation including view layouts, data flow, receipt system, and API endpoints.

## License

MIT
