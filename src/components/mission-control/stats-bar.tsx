"use client";

interface Stat {
  label: string;
  value: string | number;
  color?: string;
}

export function StatsBar({ stats }: { stats: Stat[] }) {
  return (
    <div className="flex items-center gap-6 px-4 py-2 bg-zinc-900/50 border-b border-zinc-800 overflow-x-auto">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{stat.label}</span>
          <span className={`text-sm font-bold tabular-nums ${stat.color || "text-zinc-200"}`}>
            {stat.value}
          </span>
        </div>
      ))}
    </div>
  );
}
