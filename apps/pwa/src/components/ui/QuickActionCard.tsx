"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export function QuickActionCard({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="hari-card group flex items-start justify-between gap-3 rounded-2xl p-4 transition hover:border-accent/40 hover:shadow-glow-blue"
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent transition group-hover:bg-accent/25"
          aria-hidden="true"
        >
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink-primary">{title}</h3>
          <p className="mt-0.5 text-xs text-ink-secondary">{description}</p>
        </div>
      </div>
      <ArrowUpRight
        className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-cyan"
        aria-hidden="true"
      />
    </Link>
  );
}

