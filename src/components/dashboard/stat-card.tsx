"use client";

import { type ReactNode } from "react";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accentColor,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  accentColor?: string;
}) {
  return (
    <div
      className="group relative rounded-xl px-4 py-4 transition-all duration-200"
      style={{
        background: "var(--d-card)",
        border: "1px solid var(--d-border)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "var(--d-card-hover)";
        e.currentTarget.style.borderColor = "var(--d-border-strong)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "var(--d-card)";
        e.currentTarget.style.borderColor = "var(--d-border)";
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-sm uppercase tracking-wider font-medium"
          style={{ color: "var(--d-text-muted)" }}
        >
          {title}
        </span>
        {icon && (
          <span
            className="transition-colors"
            style={{ color: "var(--d-text-muted)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "var(--d-text)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "var(--d-text-muted)";
            }}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className="text-2xl font-bold mt-1.5 tabular-nums tracking-tight"
        style={{ color: "var(--d-text)" }}
      >
        {value}
      </div>
      {subtitle && (
        <p
          className="text-sm mt-0.5"
          style={{ color: "var(--d-text-muted)" }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
