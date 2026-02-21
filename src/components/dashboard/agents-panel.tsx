"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Agent {
  name: string;
  description: string;
  model: string;
  tools: string;
}

interface Skill {
  name: string;
  description: string;
}

interface TeamTemplate {
  name: string;
  description: string;
  members: { name: string; model: string; role: string }[];
}

const modelColors: Record<string, string> = {
  opus: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  sonnet: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  haiku: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  inherit: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
};

function getModelColor(model: string): string {
  if (model.includes("opus")) return modelColors.opus;
  if (model.includes("sonnet")) return modelColors.sonnet;
  if (model.includes("haiku")) return modelColors.haiku;
  return modelColors[model] || modelColors.inherit;
}

export function AgentsPanel({
  agents,
  skills,
  teamTemplates,
}: {
  agents: Agent[];
  skills: Skill[];
  teamTemplates: TeamTemplate[];
}) {
  return (
    <div className="space-y-4">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100 flex items-center gap-2">
            Agents
            <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">{agents.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {agents.map((agent) => (
              <div key={agent.name} className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-zinc-200">{agent.name}</span>
                  <Badge variant="outline" className={`text-xs ${getModelColor(agent.model)}`}>
                    {agent.model}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-500 line-clamp-2">{agent.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100 flex items-center gap-2">
            Skills
            <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">{skills.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {skills.map((skill) => (
              <div key={skill.name} className="p-2 rounded bg-zinc-800/50 border border-zinc-700/50">
                <span className="text-sm font-mono text-violet-400">/{skill.name}</span>
                <p className="text-xs text-zinc-500 mt-1 line-clamp-1">{skill.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-zinc-100 flex items-center gap-2">
            Team Templates
            <Badge variant="secondary" className="bg-zinc-800 text-zinc-400">{teamTemplates.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {teamTemplates.map((team) => (
              <div key={team.name} className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
                <span className="text-sm font-medium text-zinc-200">{team.name}</span>
                <p className="text-xs text-zinc-500 mb-2">{team.description}</p>
                <div className="flex flex-wrap gap-1">
                  {team.members.map((m) => (
                    <Badge key={m.name} variant="outline" className={`text-xs ${getModelColor(m.model)}`}>
                      {m.name} ({m.model})
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
