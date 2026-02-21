"use client";

import { Badge } from "@/components/ui/badge";

interface Skill {
  id: string;
  name: string;
  description: string;
  status: string;
}

interface Team {
  name: string;
  description: string;
  members: { name: string; model: string; role: string }[];
}

const modelColors: Record<string, string> = {
  opus: "bg-violet-500/20 text-violet-300",
  sonnet: "bg-cyan-500/20 text-cyan-300",
  haiku: "bg-emerald-500/20 text-emerald-300",
};

function getModelBadge(model: string): string {
  for (const [key, val] of Object.entries(modelColors)) {
    if (model.includes(key)) return val;
  }
  return "bg-zinc-500/20 text-zinc-300";
}

export function SkillsPanel({ skills, teams }: { skills: Skill[]; teams: Team[] }) {
  return (
    <div className="space-y-4">
      {/* Skills */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
        <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">Skills</h3>
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-xs">
            {skills.length}
          </Badge>
        </div>
        <div className="p-2 grid grid-cols-2 md:grid-cols-3 gap-1">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="p-2 rounded bg-zinc-800/30 border border-zinc-700/30 hover:border-violet-500/30 transition-colors"
            >
              <span className="text-xs font-mono text-violet-400">/{skill.name}</span>
              {skill.description && (
                <p className="text-[10px] text-zinc-500 mt-0.5 line-clamp-1">{skill.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Team Templates */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
        <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-200">Team Templates</h3>
          <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-xs">
            {teams.length}
          </Badge>
        </div>
        <div className="p-2 space-y-2">
          {teams.map((team) => (
            <div
              key={team.name}
              className="p-2 rounded bg-zinc-800/30 border border-zinc-700/30"
            >
              <span className="text-xs font-medium text-zinc-200">{team.name}</span>
              <p className="text-[10px] text-zinc-500 mb-1.5">{team.description}</p>
              <div className="flex flex-wrap gap-1">
                {team.members.map((m) => (
                  <Badge
                    key={m.name}
                    variant="outline"
                    className={`text-[9px] px-1.5 py-0 ${getModelBadge(m.model)}`}
                  >
                    {m.name}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
