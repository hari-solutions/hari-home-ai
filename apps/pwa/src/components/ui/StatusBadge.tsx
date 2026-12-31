"use client";

import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "danger" | "info" | "offline";

const TONE_CLASSES: Record<StatusTone, { bg: string; dot: string; text: string }> = {
  success: {
    bg: "bg-status-success/15 border-status-success/30",
    dot: "bg-status-success",
    text: "text-status-success",
  },
  warning: {
    bg: "bg-status-warning/15 border-status-warning/30",
    dot: "bg-status-warning",
    text: "text-status-warning",
  },
  danger: {
    bg: "bg-status-danger/15 border-status-danger/30",
    dot: "bg-status-danger",
    text: "text-status-danger",
  },
  info: {
    bg: "bg-accent/15 border-accent/30",
    dot: "bg-accent-cyan",
    text: "text-accent-cyan",
  },
  offline: {
    bg: "bg-white/5 border-white/10",
    dot: "bg-status-offline",
    text: "text-ink-secondary",
  },
};

/**
 * WCAG-compliant non-color-only status indicator (dot + optional icon + text label).
 */
export function StatusBadge({
  tone,
  label,
  icon,
}: {
  tone: StatusTone;
  label: string;
  icon?: ReactNode;
}) {
  const cls = TONE_CLASSES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${cls.bg} ${cls.text}`}
    >
      {icon ? (
        <span aria-hidden="true" className="flex items-center">
          {icon}
        </span>
      ) : (
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />
      )}
      <span>{label}</span>
    </span>
  );
}

