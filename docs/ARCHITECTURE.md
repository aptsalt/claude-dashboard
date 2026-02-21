# Claude Code Control Dashboard

## What This Is
Next.js dashboard for monitoring the Claude Code ecosystem.
Runs on http://localhost:3457. Receives hook events from Claude Code sessions.

## Architecture
- API routes read from `~/.claude/` directory (stats-cache.json, .claude.json, agents/, commands/)
- Events received via POST from Claude Code hooks to `/api/events` and `/api/speak`
- Client-side polling every 10s for data freshness
- In-memory event store (events are session-scoped, not persisted)
- Receipt log system writes to `~/.claude/receipts/YYYY-MM-DD.md` (persistent, Obsidian-compatible)

## Stack
Next.js 16 + App Router + Tailwind v4 + shadcn/ui + Recharts

## Key Files
- Data layer: `src/lib/claude-data.ts` — reads all ~/.claude/ files
- Event store: `src/lib/events-store.ts` — in-memory event buffer + auto-receipt generation
- Receipt writer: `src/lib/receipts.ts` — server-side receipt log writer
- Types: `src/lib/types.ts` — all shared interfaces
- API routes: `src/app/api/` (stats, mcp, agents, events, speak, sessions, receipts)
- Dashboard: `src/app/page.tsx` — main control room page
- Views: `src/components/views/` — all 8 view components
- Components: `src/components/dashboard/` — chart, panel, card components

## Views & Layout

### Navigation — Expandable Icon Rail (`icon-rail.tsx`)
- Collapsed (default): 60px wide, icons only. Hover shows tooltip label.
- Expanded: 200px wide, icons + text labels. Toggle via chevron at bottom.
- State controlled in `page.tsx` via `railExpanded` / `setRailExpanded`.

### Home View — Ecosystem Visualization
- Stat cards row (sessions, messages, tool calls, today, cost, active counts)
- **3D Ecosystem Viz** (`ecosystem-viz.tsx`): Canvas-based 3D vector space visualization
  - Origin at center. X = horizontal, Y = vertical, Z = depth (into screen)
  - Perspective projection from 3D → 2D with focal length 600
  - Slow Y-axis rotation for continuous depth feel
  - Each entity type spreads along a preferred axis direction:
    - Agents (violet) → +X (right)
    - MCP (green) → -X (left)
    - Skills (cyan) → -Y (up)
    - Teams (amber) → +Y (down)
  - All nodes start at origin (0,0,0), spring toward targets
  - Active nodes spread outward (120 units), inactive cluster near center (12 units)
  - Nodes within same type stagger using golden angle to avoid overlap
  - Active nodes glow with radial gradient; high-activity nodes pulse
  - Back-to-front z-sorting for correct overlap
  - Edges drawn between related MCP ↔ Agent when tool_use events exist
  - Hover shows tooltip with node name + type
  - Legend at bottom-left, axis labels (X/Y/Z) on axis endpoints
- Daily activity chart, model token usage chart, hour heatmap (same as before)
- Quick-nav cards removed (use the icon rail instead)

### Entity Views — Kanban Layout
All entity views (Agents, MCP, Skills, Teams) use a 3-column Kanban board:

**Kanban Column** (`kanban-column.tsx`):
- Reusable generic component: `KanbanColumn<T>` with render prop pattern
- Props: `title`, `count`, `color` (badge classes), `items[]`, `renderItem()`, `emptyText`
- Full-height scrollable columns with sticky header badge

**Agents View** (`agents-view.tsx`):
- Inactive: Available/catalog agents with "On" activate button
- Active: Active agents with "Off" deactivate button (appears on hover)
- Done: `session_end` events from last 30 minutes (timestamp + message)
- Search bar filters all 3 columns by name/description/category

**MCP View** (`mcp-view.tsx`):
- Inactive: Disabled MCP servers with toggle switch to enable
- Active: Active MCP servers with toggle switch to disable
- Done: `tool_complete` events matching `mcp__*` from last 30 min (server name + tool name + timestamp)

**Skills View** (`skills-view.tsx`):
- Inactive: Empty (skills are always available)
- Active: All skills displayed as cards
- Done: Recent events where tool matches a skill name (skill name + timestamp)

**Teams View** (`teams-view.tsx`):
- Inactive: Team templates from registry (with member badges)
- Active: Active teams fetched from `/api/agents` endpoint
- Done: Empty placeholder (no team completion events exist yet)

## Receipt System

### How It Works
- Auto-generated from event ingestion in `events-store.ts`
- Triggers on two event types:
  - `session_end` → writes `agent:session | session_end | {message}`
  - `tool_complete` where tool starts with `mcp__` → writes `mcp:{server} | tool_complete | {tool}`
- Written to `~/.claude/receipts/YYYY-MM-DD.md` as daily append-only markdown files
- Each line: `- HH:MM:SS | type:name | action | detail`
- Designed for Obsidian daily notes integration — symlink or include via vault

### API (`/api/receipts`)
- `GET ?date=YYYY-MM-DD` — returns receipts for a date (defaults to today)
- `POST { type, name, action, detail }` — manually append a receipt entry

### Manual Receipt Example
```bash
curl -X POST http://localhost:3457/api/receipts \
  -H "Content-Type: application/json" \
  -d '{"type":"agent","name":"code-review","action":"completed","detail":"PR #42 reviewed"}'
```

## Data Flow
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

Events flow into:
  - Home view ecosystem viz (activity levels, edges)
  - Agents/MCP/Skills "Done" kanban columns (last 30 min)
  - Live view (real-time feed)
```
