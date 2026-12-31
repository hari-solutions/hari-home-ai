"use client";

import type { ReactNode } from "react";

export function MetricCard({
  label,
  value,
  sublabel,
  icon,
  accent = "blue",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ReactNode;
  accent?: "blue" | "purple" | "cyan" | "success" | "danger";
}) {
  const iconBg = {
    blue: "bg-accent/15 text-accent",
    purple: "bg-accent-purple/15 text-accent-purple-soft",
    cyan: "bg-accent-cyan/15 text-accent-cyan",
    success: "bg-status-success/15 text-status-success",
    danger: "bg-status-danger/15 text-status-danger",
  }[accent];

  return (
    <article className="hari-card rounded-2xl p-5 transition hover:border-white/15">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">{label}</p>
          <p className="text-2xl font-semibold tracking-tight text-ink-primary">{value}</p>
          {sublabel && <p className="text-xs text-ink-secondary">{sublabel}</p>}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
    </article>
  );
}
