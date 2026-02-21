"use client";

import { ReactNode } from "react";

export function KanbanColumn<T>({
  title,
  count,
  color,
  colorStyle,
  items,
  renderItem,
  emptyText,
}: {
  title: string;
  count: number;
  color: string;
  colorStyle?: React.CSSProperties;
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  emptyText: string;
}) {
  return (
    <div className="flex-1 min-w-[280px] flex flex-col backdrop-blur-sm rounded-xl border overflow-hidden" style={{ background: 'color-mix(in srgb, var(--d-card) 40%, transparent)', borderColor: 'var(--d-border)' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--d-border)', background: 'var(--d-card-hover)' }}>
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-semibold" style={{ color: 'var(--d-text)' }}>{title}</h3>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${color}`} style={colorStyle}>
            {count}
          </span>
        </div>
      </div>
      {/* Scrollable body */}
      <div className="flex-1 overflow-auto p-3 space-y-2 kanban-scroll">
        {items.length > 0 ? (
          items.map((item, i) => (
            <div key={i} className="animate-fadeIn" style={{ animationDelay: `${i * 30}ms`, animationFillMode: "backwards" }}>
              {renderItem(item, i)}
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="w-10 h-10 rounded-full flex items-center justify-center mb-3" style={{ background: 'color-mix(in srgb, var(--d-border) 30%, transparent)' }}>
              <div className="w-4 h-4 rounded-full" style={{ background: 'color-mix(in srgb, var(--d-border) 40%, transparent)' }} />
            </div>
            <p className="text-sm text-center" style={{ color: 'var(--d-text-faint)' }}>{emptyText}</p>
          </div>
        )}
      </div>
    </div>
  );
}
