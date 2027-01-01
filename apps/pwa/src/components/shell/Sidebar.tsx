"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mic,
  MessageSquare,
  Users,
  ShieldAlert,
  Music,
  Clock,
  Cpu,
  Smartphone,
  Settings,
  Brain,
  Lock,
  UserCircle,
} from "lucide-react";

export const PRIMARY_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assistant", label: "Voice Assistant", icon: Mic },
  { href: "/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/family", label: "Family Members", icon: Users },
  { href: "/emergency", label: "Emergency", icon: ShieldAlert },
  { href: "/media", label: "Media & Stories", icon: Music },
  { href: "/routines", label: "Routines", icon: Clock },
  { href: "/ai-connection", label: "AI Connection", icon: Cpu },
  { href: "/devices", label: "Devices", icon: Smartphone },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export const SECONDARY_NAV = [
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/privacy", label: "Privacy & Audit", icon: Lock },
  { href: "/account", label: "Account", icon: UserCircle },
] as const;

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Sidebar navigation"
      className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/10 bg-surface/90 backdrop-blur-xl lg:flex"
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent-cyan/25 via-accent/20 to-accent-purple/30 shadow-[0_0_24px_rgba(53,201,255,0.3)] ring-1 ring-accent-cyan/40">
          <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
            <path
              d="M5 14L16 5l11 9v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V14z"
              fill="none"
              stroke="url(#hariHouseGrad)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="hariHouseGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#35C9FF" />
                <stop offset="55%" stopColor="#3686F5" />
                <stop offset="100%" stopColor="#8257F5" />
              </linearGradient>
            </defs>
            <text
              x="16"
              y="22"
              textAnchor="middle"
              fill="#F5F7FC"
              fontSize="12"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
            >
              H
            </text>
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-ink-primary">Hari Home AI</p>
          <p className="text-[11px] text-ink-muted">Your Home Assistant</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-gradient-to-r from-accent/20 to-accent-purple/10 text-ink-primary shadow-[inset_0_0_0_1px_rgba(54,134,245,0.35)]"
                      : "text-ink-secondary hover:bg-white/5 hover:text-ink-primary"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-accent-cyan" : "text-ink-muted"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-white/10 pt-4">
          <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Personal &amp; Security
          </p>
          <ul className="space-y-1">
            {SECONDARY_NAV.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-accent/15 text-accent-cyan"
                        : "text-ink-secondary hover:bg-white/5 hover:text-ink-primary"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </aside>
  );
}
