"use client";

import { useRef, useEffect, useCallback, useMemo } from "react";
import { useTheme } from "@/lib/theme";
import type { AgentRegistry, ClaudeEvent, StatsData } from "@/lib/types";

interface Node2D {
  id: string;
  type: "agent" | "mcp" | "skill" | "team";
  label: string;
  active: boolean;
  activity: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  hash: number;
  angleOffset: number;
}

// Connection between two active nodes that are related
interface Connection {
  fromId: string;
  toId: string;
}

const COLORS: Record<string, { fill: string; rgb: [number, number, number]; dim: [number, number, number] }> = {
  agent: { fill: "#c084fc", rgb: [192, 132, 252], dim: [140, 100, 220] },
  mcp: { fill: "#86efac", rgb: [134, 239, 172], dim: [90, 180, 110] },
  skill: { fill: "#93c5fd", rgb: [147, 197, 253], dim: [90, 140, 220] },
  team: { fill: "#fdba74", rgb: [253, 186, 116], dim: [200, 150, 90] },
};

// Each type gets a quadrant sector of the center circle
// agent=top-right, mcp=top-left, skill=bottom-left, team=bottom-right
const TYPE_SECTOR: Record<string, number> = {
  agent: 0,             // 315° to 45° → center angle 0°
  mcp: Math.PI / 2,     // 45° to 135° → center angle 90° (top-left in canvas coords)
  skill: Math.PI,       // 135° to 225° → center angle 180°
  team: Math.PI * 1.5,  // 225° to 315° → center angle 270°
};

const CENTER_RADIUS = 75;   // radius of the center cluster circle
const ACTIVE_DIST = 200;    // how far active nodes stretch out
const SPRING = 0.02;
const DAMPING = 0.86;
const REPULSION_DIST_SQ = 700;

function simpleHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function buildNodes(
  registry: AgentRegistry,
  mcpActiveCount: number,
  events: ClaudeEvent[]
): { nodes: Node2D[]; connections: Connection[] } {
  const nodes: Node2D[] = [];
  const connections: Connection[] = [];
  // Use all events in the buffer (up to 500, typically covers the current day)
  // This ensures nodes show activity from the full session, not just last 5 min
  const recent = events;
  const toolCounts = new Map<string, number>();
  for (const e of recent) {
    if (e.tool) toolCounts.set(e.tool, (toolCounts.get(e.tool) || 0) + 1);
  }

  // Track which MCP servers are used (for connections)
  const activeMcpServers = new Set<string>();
  for (const e of recent) {
    if (e.tool?.startsWith("mcp__")) activeMcpServers.add(e.tool.split("__")[1]);
  }

  // --- Agents ---
  const allAgents = [...registry.agents.active, ...registry.agents.available];
  const agentCount = Math.max(allAgents.length, 1);
  allAgents.forEach((a, i) => {
    const active = a.status === "active";
    const hash = simpleHash(`agent-${a.id}`);
    const sectorBase = TYPE_SECTOR.agent;
    const spread = (Math.PI / 2) * 0.8; // stay within ~80% of quadrant
    const angle = sectorBase - spread / 2 + (i / agentCount) * spread;

    let tx: number, ty: number;
    if (active) {
      // Stretch outward from center
      const outAngle = sectorBase + ((hash % 100) / 100 - 0.5) * 1.2;
      tx = Math.cos(outAngle) * (ACTIVE_DIST + (hash % 60));
      ty = Math.sin(outAngle) * (ACTIVE_DIST + (hash % 60));
    } else {
      // Cluster inside center circle in this type's sector
      const dist = 20 + (hash % (CENTER_RADIUS - 25));
      tx = Math.cos(angle) * dist;
      ty = Math.sin(angle) * dist;
    }

    nodes.push({
      id: `agent-${a.id}`, type: "agent", label: a.name, active,
      activity: 0, x: 0, y: 0, vx: 0, vy: 0, tx, ty,
      hash, angleOffset: (hash % 1000) / 1000 * Math.PI * 2,
    });
  });

  // --- MCP ---
  const mcpNames = [...activeMcpServers];
  const mcpTotal = Math.max(mcpActiveCount, mcpNames.length, 1);
  for (let i = 0; i < Math.max(mcpActiveCount, mcpNames.length); i++) {
    const name = mcpNames[i] || `server-${i}`;
    const count = recent.filter((e) => e.tool?.startsWith(`mcp__${name}__`)).length;
    const hash = simpleHash(`mcp-${name}`);
    const sectorBase = TYPE_SECTOR.mcp;
    const spread = (Math.PI / 2) * 0.8;
    const angle = sectorBase - spread / 2 + (i / mcpTotal) * spread;
    const isActive = count > 0;

    let tx: number, ty: number;
    if (isActive) {
      const outAngle = sectorBase + ((hash % 100) / 100 - 0.5) * 1.2;
      tx = Math.cos(outAngle) * (ACTIVE_DIST + (hash % 50));
      ty = Math.sin(outAngle) * (ACTIVE_DIST + (hash % 50));
    } else {
      const dist = 20 + (hash % (CENTER_RADIUS - 25));
      tx = Math.cos(angle) * dist;
      ty = Math.sin(angle) * dist;
    }

    nodes.push({
      id: `mcp-${name}`, type: "mcp", label: name, active: isActive,
      activity: Math.min(count / 10, 1), x: 0, y: 0, vx: 0, vy: 0, tx, ty,
      hash, angleOffset: (hash % 1000) / 1000 * Math.PI * 2,
    });

    // Connection: active MCP ↔ active agents
    if (isActive) {
      for (const a of allAgents) {
        if (a.status === "active") {
          connections.push({ fromId: `mcp-${name}`, toId: `agent-${a.id}` });
        }
      }
    }
  }

  // --- Skills ---
  const skillCount = Math.max(registry.skills.length, 1);
  registry.skills.forEach((s, i) => {
    const count = toolCounts.get(s.name) || 0;
    const hash = simpleHash(`skill-${s.id}`);
    const sectorBase = TYPE_SECTOR.skill;
    const spread = (Math.PI / 2) * 0.8;
    const angle = sectorBase - spread / 2 + (i / skillCount) * spread;
    const isActive = count > 0;

    let tx: number, ty: number;
    if (isActive) {
      const outAngle = sectorBase + ((hash % 100) / 100 - 0.5) * 1.2;
      tx = Math.cos(outAngle) * (ACTIVE_DIST - 20 + (hash % 50));
      ty = Math.sin(outAngle) * (ACTIVE_DIST - 20 + (hash % 50));
    } else {
      const dist = 20 + (hash % (CENTER_RADIUS - 25));
      tx = Math.cos(angle) * dist;
      ty = Math.sin(angle) * dist;
    }

    nodes.push({
      id: `skill-${s.id}`, type: "skill", label: s.name, active: isActive,
      activity: Math.min(count / 10, 1), x: 0, y: 0, vx: 0, vy: 0, tx, ty,
      hash, angleOffset: (hash % 1000) / 1000 * Math.PI * 2,
    });

    // Connection: active skill ↔ active agents (agent invoked the skill)
    if (isActive) {
      for (const a of allAgents) {
        if (a.status === "active") {
          connections.push({ fromId: `skill-${s.id}`, toId: `agent-${a.id}` });
        }
      }
    }
  });

  // --- Teams ---
  const teamCount = Math.max(registry.teams.length, 1);
  registry.teams.forEach((t, i) => {
    const hash = simpleHash(`team-${t.name}`);
    const sectorBase = TYPE_SECTOR.team;
    const spread = (Math.PI / 2) * 0.8;
    const angle = sectorBase - spread / 2 + (i / teamCount) * spread;

    // Teams are always inactive (no recent activity signal)
    const dist = 20 + (hash % (CENTER_RADIUS - 25));
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist;

    nodes.push({
      id: `team-${t.name}`, type: "team", label: t.name, active: false,
      activity: 0, x: 0, y: 0, vx: 0, vy: 0, tx, ty,
      hash, angleOffset: (hash % 1000) / 1000 * Math.PI * 2,
    });
  });

  return { nodes, connections };
}

/** Advances the orbital angle of inactive nodes. Runs once per animation frame. */
function driftInactive(nodes: Node2D[]) {
  for (const n of nodes) {
    if (!n.active) n.angleOffset += 0.0003;
  }
}

/** Springs nodes toward their targets and pushes close neighbours apart, in place. */
function stepPhysics(nodes: Node2D[], now: number) {
  // Physics
  for (const n of nodes) {
    if (!n.active) {
      // Breathing: oscillate target distance around center
      const breathPhase = Math.sin(now * 0.0008 + n.hash) * 0.12;
      const baseDist = Math.sqrt(n.tx * n.tx + n.ty * n.ty);
      const breathDist = baseDist * (1 + breathPhase);
      const baseAngle = Math.atan2(n.ty, n.tx);
      const driftAngle = baseAngle + (n.angleOffset - ((n.hash % 1000) / 1000 * Math.PI * 2));
      const btx = Math.cos(driftAngle) * breathDist;
      const bty = Math.sin(driftAngle) * breathDist;
      n.vx += (btx - n.x) * SPRING;
      n.vy += (bty - n.y) * SPRING;
    } else {
      // Active: spring to outer target + vibration
      n.vx += (n.tx - n.x) * SPRING;
      n.vy += (n.ty - n.y) * SPRING;
    }
    n.vx *= DAMPING;
    n.vy *= DAMPING;
    n.x += n.vx;
    n.y += n.vy;
  }

  // Repulsion between nearby nodes
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < REPULSION_DIST_SQ && d2 > 0.1) {
        const d = Math.sqrt(d2);
        const f = 120 / (d2 + 40);
        nodes[i].vx += (dx / d) * f;
        nodes[i].vy += (dy / d) * f;
        nodes[j].vx -= (dx / d) * f;
        nodes[j].vy -= (dy / d) * f;
      }
    }
  }
}

export function EcosystemViz({
  registry,
  events,
  mcpActiveCount,
}: {
  registry: AgentRegistry;
  events: ClaudeEvent[];
  statsData: StatsData;
  mcpActiveCount: number;
}) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<Node2D[]>([]);
  const connectionsRef = useRef<Connection[]>([]);
  const frameRef = useRef(0);
  const mouseRef = useRef({ x: -9999, y: -9999 });

  const built = useMemo(
    () => buildNodes(registry, mcpActiveCount, events),
    [registry, mcpActiveCount, events]
  );

  useEffect(() => {
    const oldMap = new Map(nodesRef.current.map((n) => [n.id, n]));
    nodesRef.current = built.nodes.map((node) => {
      const old = oldMap.get(node.id);
      return old
        ? { ...node, x: old.x, y: old.y, vx: old.vx, vy: old.vy, angleOffset: old.angleOffset }
        : { ...node };
    });
    connectionsRef.current = built.connections;
  }, [built]);

  const simulate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const nodes = nodesRef.current;
    const connections = connectionsRef.current;
    const now = Date.now();

    // Theme-aware canvas colors
    const t = theme === "dark" ? {
      bgCenter: "#2f3148", bgMid: "#2b2d3e", bgEdge: "#232538",
      nebulaInner: "rgba(137, 180, 250, 0.06)", nebulaOuter: "rgba(139, 92, 246, 0.03)",
      stars: "rgba(226, 229, 240, 0.12)",
      ringGlow: "rgba(137, 180, 250, 0.05)", ringStroke: "rgba(137, 180, 250, 0.18)",
      coreGlow0: "rgba(137, 180, 250, 0.06)", coreGlow1: "rgba(139, 92, 246, 0.03)",
      coreGlow2: "rgba(137, 180, 250, 0.015)", coreGlow3: "rgba(0, 0, 0, 0)",
      sectorDivider: "rgba(137, 180, 250, 0.08)",
      sectorLabelAlpha: 0.5,
      centerDot: "rgba(137, 180, 250, 0.3)",
      connectionLine: "rgba(63, 63, 70, 0.12)",
      connectionDot: "rgba(113, 113, 122, 0.25)",
      tetherAlpha: 0.04,
      tooltipBg: "rgba(35, 37, 56, 0.95)", tooltipText: "#e2e5f0",
      legendBg: "rgba(35, 37, 56, 0.92)", legendBorder: "rgba(74, 77, 98, 0.5)",
      legendText: "#e2e5f0", legendDim: "rgba(156, 160, 184, 0.5)",
      legendDivider: "rgba(74, 77, 98, 0.3)", legendNone: "rgba(156, 160, 184, 0.3)",
      nodeWhiteCenter: "rgba(255,255,255,0.25)",
    } : {
      bgCenter: "#f0efe8", bgMid: "#faf9f5", bgEdge: "#f5f4f0",
      nebulaInner: "rgba(212, 113, 75, 0.06)", nebulaOuter: "rgba(124, 58, 237, 0.03)",
      stars: "rgba(20, 20, 19, 0.06)",
      ringGlow: "rgba(31, 30, 29, 0.08)", ringStroke: "rgba(31, 30, 29, 0.15)",
      coreGlow0: "rgba(180, 140, 100, 0.06)", coreGlow1: "rgba(160, 120, 80, 0.03)",
      coreGlow2: "rgba(140, 110, 70, 0.015)", coreGlow3: "rgba(0, 0, 0, 0)",
      sectorDivider: "rgba(31, 30, 29, 0.06)",
      sectorLabelAlpha: 0.4,
      centerDot: "rgba(31, 30, 29, 0.2)",
      connectionLine: "rgba(31, 30, 29, 0.08)",
      connectionDot: "rgba(31, 30, 29, 0.15)",
      tetherAlpha: 0.06,
      tooltipBg: "rgba(20, 20, 19, 0.92)", tooltipText: "#faf9f5",
      legendBg: "rgba(255, 255, 255, 0.92)", legendBorder: "rgba(31, 30, 29, 0.12)",
      legendText: "#141413", legendDim: "#73726c",
      legendDivider: "rgba(31, 30, 29, 0.08)", legendNone: "rgba(31, 30, 29, 0.25)",
      nodeWhiteCenter: "rgba(0,0,0,0.12)",
    };

    // Slow orbital drift for inactive
    driftInactive(nodes);

    stepPhysics(nodes, now);

    // ── Background — user palette tinted ──
    const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
    bgGrad.addColorStop(0, t.bgCenter);
    bgGrad.addColorStop(0.5, t.bgMid);
    bgGrad.addColorStop(1, t.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle violet nebula glow at center
    const nebula = ctx.createRadialGradient(cx, cy, 0, cx, cy, 280);
    nebula.addColorStop(0, t.nebulaInner);
    nebula.addColorStop(0.4, t.nebulaOuter);
    nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    // Tiny static stars (seeded from canvas size so they don't jump)
    ctx.fillStyle = t.stars;
    for (let i = 0; i < 60; i++) {
      const sx2 = ((i * 7919 + 1) % w);
      const sy2 = ((i * 6271 + 3) % h);
      const sr = 0.5 + ((i * 31) % 3) * 0.3;
      const twinkle = 0.1 + Math.sin(now * 0.001 + i * 2.3) * 0.08;
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx2, sy2, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // ── Center circle boundary (the "membrane") ──
    const breathR = CENTER_RADIUS + Math.sin(now * 0.0006) * 4;

    // Outer glow ring
    ctx.beginPath();
    ctx.arc(cx, cy, breathR + 8, 0, Math.PI * 2);
    ctx.strokeStyle = t.ringGlow;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Main ring
    ctx.beginPath();
    ctx.arc(cx, cy, breathR, 0, Math.PI * 2);
    ctx.strokeStyle = t.ringStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner glow fill
    const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, breathR);
    coreGlow.addColorStop(0, t.coreGlow0);
    coreGlow.addColorStop(0.5, t.coreGlow1);
    coreGlow.addColorStop(0.85, t.coreGlow2);
    coreGlow.addColorStop(1, t.coreGlow3);
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, breathR, 0, Math.PI * 2);
    ctx.fill();

    // Sector divider lines inside center circle
    ctx.strokeStyle = t.sectorDivider;
    ctx.lineWidth = 0.5;
    for (const angle of [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * breathR, cy + Math.sin(angle) * breathR);
      ctx.stroke();
    }

    // Sector labels — colored per type
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    const labelDist = CENTER_RADIUS + 20;
    const sectorLabels: [string, string, [number, number, number]][] = [
      ["AGENTS", "agent", COLORS.agent.rgb],
      ["MCP", "mcp", COLORS.mcp.rgb],
      ["SKILLS", "skill", COLORS.skill.rgb],
      ["TEAMS", "team", COLORS.team.rgb],
    ];
    for (const [text, type, rgb] of sectorLabels) {
      const angle = TYPE_SECTOR[type];
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, ${t.sectorLabelAlpha})`;
      ctx.fillText(text, cx + Math.cos(angle) * labelDist, cy + Math.sin(angle) * labelDist + 4);
    }

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = t.centerDot;
    ctx.fill();

    // ── Connection lines: thin gray membrane lines between related active nodes ──
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    for (const conn of connections) {
      const from = nodeMap.get(conn.fromId);
      const to = nodeMap.get(conn.toId);
      if (!from || !to) continue;
      // Only draw if at least one is visibly outside center
      const fromDist = Math.sqrt(from.x * from.x + from.y * from.y);
      const toDist = Math.sqrt(to.x * to.x + to.y * to.y);
      if (fromDist < CENTER_RADIUS * 0.8 && toDist < CENTER_RADIUS * 0.8) continue;

      const x1 = cx + from.x;
      const y1 = cy + from.y;
      const x2 = cx + to.x;
      const y2 = cy + to.y;

      // Thin gray curved line
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      // Curve toward center for organic feel
      const ctrlX = midX * 0.6 + cx * 0.4;
      const ctrlY = midY * 0.6 + cy * 0.4;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
      ctx.strokeStyle = t.connectionLine;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // Slow animated dot traveling along the connection
      const bp = ((now * 0.0004 + from.hash * 0.001) % 1);
      const dotX = (1 - bp) * (1 - bp) * x1 + 2 * (1 - bp) * bp * ctrlX + bp * bp * x2;
      const dotY = (1 - bp) * (1 - bp) * y1 + 2 * (1 - bp) * bp * ctrlY + bp * bp * y2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = t.connectionDot;
      ctx.fill();
    }

    // ── Tether lines from active nodes back to center (faint) ──
    for (const node of nodes) {
      if (!node.active) continue;
      const dist = Math.sqrt(node.x * node.x + node.y * node.y);
      if (dist < CENTER_RADIUS) continue;
      const { rgb } = COLORS[node.type];
      const sx = cx + node.x;
      const sy = cy + node.y;
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, ${t.tetherAlpha})`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    // ── Draw nodes ──
    let hovered: { node: Node2D; sx: number; sy: number } | null = null;
    const mx = mouseRef.current.x;
    const my = mouseRef.current.y;

    for (const node of nodes) {
      let sx = cx + node.x;
      let sy = cy + node.y;
      const { rgb, dim } = COLORS[node.type];
      const c = node.active ? rgb : dim;

      // Active vibration jitter
      if (node.active && node.activity > 0) {
        const jitterX = Math.sin(now * 0.005 + node.hash) * 2 * node.activity;
        const jitterY = Math.cos(now * 0.005 + node.hash * 1.3) * 2 * node.activity;
        sx += jitterX;
        sy += jitterY;
      }

      const r = node.active ? 7 : 4;

      // Inactive breathing: radius + opacity oscillation
      let nodeOpacity = node.active ? 0.85 : 0.35;
      let renderR = r;
      if (!node.active) {
        const breathPhase = Math.sin(now * 0.0008 + node.hash);
        renderR = r * (1 + breathPhase * 0.12);
        nodeOpacity = 0.35 + breathPhase * 0.08;
      }

      // Glow for active
      if (node.active) {
        const glowRadius = node.activity > 0 ? renderR * (3.5 + node.activity * 2) : renderR * 3;
        const glowAlpha = node.activity > 0 ? 0.15 + node.activity * 0.1 : 0.12;
        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowRadius);
        glow.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]}, ${glowAlpha})`);
        glow.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]}, 0)`);
        ctx.beginPath();
        ctx.arc(sx, sy, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
      }

      // Activity pulse ring
      if (node.activity > 0) {
        const phase = ((now / 1500 + node.x * 0.01) % 1);
        const pulseR = renderR + renderR * 2.5 * phase;
        ctx.beginPath();
        ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]}, ${(1 - phase) * 0.2 * node.activity})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(sx, sy, renderR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]}, ${nodeOpacity})`;
      ctx.fill();

      // Green border ring for active nodes
      if (node.active) {
        const greenPulse = 0.6 + Math.sin(now * 0.003 + node.hash) * 0.2;
        ctx.beginPath();
        ctx.arc(sx, sy, renderR + 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(134, 239, 172, ${greenPulse})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Bright center dot for active
      if (node.active) {
        ctx.beginPath();
        ctx.arc(sx, sy, renderR * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = t.nodeWhiteCenter;
        ctx.fill();
      }

      // Label — only for active or hovered (inactive too cluttered in center)
      if (node.active) {
        ctx.font = "600 12px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]}, 0.8)`;
        ctx.fillText(node.label, sx, sy + renderR + 14);
      }

      // Hover detection
      const dx = mx - sx;
      const dy = my - sy;
      if (dx * dx + dy * dy < (renderR + 10) * (renderR + 10)) {
        hovered = { node, sx, sy };
      }
    }

    // ── Tooltip ──
    if (hovered) {
      const { node, sx, sy } = hovered;
      const { rgb } = COLORS[node.type];
      const text = node.label;
      const sub = `${node.type.toUpperCase()} ${node.active ? "Active" : "Idle"}${node.activity > 0 ? ` · ${Math.round(node.activity * 100)}%` : ""}`;

      ctx.font = "600 13px system-ui, -apple-system, sans-serif";
      const tw = Math.max(ctx.measureText(text).width, ctx.measureText(sub).width) + 24;
      const tx = Math.min(Math.max(sx - tw / 2, 8), w - tw - 8);
      const ty = sy - 50;

      ctx.fillStyle = t.tooltipBg;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, 38, 6);
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 0.4)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = "600 12px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = t.tooltipText;
      ctx.fillText(text, tx + 10, ty + 16);
      ctx.font = "11px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 0.7)`;
      ctx.fillText(sub, tx + 10, ty + 30);

      // Highlight ring on hovered node
      const hr = node.active ? 7 : 4;
      ctx.beginPath();
      ctx.arc(sx, sy, hr + 3, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 0.45)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Show label for inactive on hover
      if (!node.active) {
        const c = COLORS[node.type].dim;
        ctx.font = "11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]}, 0.7)`;
        ctx.fillText(node.label, sx, sy + hr + 16);
      }
    }

    // ── Legend panel (bottom-left, large) ──
    const types = ["agent", "mcp", "skill", "team"] as const;
    const labels = ["Agents", "MCP Servers", "Skills", "Teams"];

    // Compute total and active counts per type
    const activeAgentNames = registry.agents.active.map((a) => a.name);
    const activeMcpNames = nodes.filter((n) => n.type === "mcp" && n.active).map((n) => n.label);
    const activeSkillNames = nodes.filter((n) => n.type === "skill" && n.active).map((n) => n.label);
    const activeTeamNames = nodes.filter((n) => n.type === "team" && n.active).map((n) => n.label);

    const totalCounts = [
      registry.agents.active.length + registry.agents.available.length,
      mcpActiveCount,
      registry.skills.length,
      registry.teams.length,
    ];
    const activeCounts = [activeAgentNames.length, activeMcpNames.length, activeSkillNames.length, activeTeamNames.length];
    const activeNames = [activeAgentNames, activeMcpNames, activeSkillNames, activeTeamNames];

    const panelW = 240;
    const rowH = 52;
    const panelH = 16 + types.length * rowH + 8;
    const panelX = 12;
    const panelY = h - panelH - 12;

    // Panel background
    ctx.fillStyle = t.legendBg;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 10);
    ctx.fill();
    ctx.strokeStyle = t.legendBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "left";

    for (let i = 0; i < types.length; i++) {
      const { rgb } = COLORS[types[i]];
      const ry = panelY + 14 + i * rowH;

      // Color dot — larger
      ctx.beginPath();
      ctx.arc(panelX + 18, ry + 8, 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      ctx.fill();

      // Green ring on dot if any active
      if (activeCounts[i] > 0) {
        ctx.beginPath();
        ctx.arc(panelX + 18, ry + 8, 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(134, 239, 172, 0.6)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Type name
      ctx.font = "600 14px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = t.legendText;
      ctx.fillText(labels[i], panelX + 32, ry + 12);

      // Active / Total count — right-aligned
      const countText = `${activeCounts[i]} / ${totalCounts[i]}`;
      ctx.font = "700 14px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = activeCounts[i] > 0 ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : t.legendDim;
      ctx.fillText(countText, panelX + panelW - 14, ry + 12);
      ctx.textAlign = "left";

      // Active label
      ctx.font = "11px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = t.legendDim;
      ctx.fillText("active / total", panelX + 32, ry + 26);

      // Active names — truncated list
      if (activeNames[i].length > 0) {
        const nameStr = activeNames[i].slice(0, 3).join(", ") + (activeNames[i].length > 3 ? ` +${activeNames[i].length - 3}` : "");
        ctx.font = "11px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]}, 0.6)`;
        // Truncate if too long
        const maxW = panelW - 48;
        let display = nameStr;
        while (ctx.measureText(display).width > maxW && display.length > 5) {
          display = display.slice(0, -4) + "...";
        }
        ctx.fillText(display, panelX + 32, ry + 40);
      } else {
        ctx.font = "italic 11px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = t.legendNone;
        ctx.fillText("none active", panelX + 32, ry + 40);
      }

      // Divider line (except last)
      if (i < types.length - 1) {
        ctx.beginPath();
        ctx.moveTo(panelX + 14, ry + rowH - 2);
        ctx.lineTo(panelX + panelW - 14, ry + rowH - 2);
        ctx.strokeStyle = t.legendDivider;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }, [registry, mcpActiveCount, theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      simulate();
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frameRef.current);
    };
  }, [simulate]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    },
    []
  );

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full rounded-lg"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        mouseRef.current = { x: -9999, y: -9999 };
      }}
    />
  );
}
