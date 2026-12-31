"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { API_ROUTES } from "@hari-home-ai/api-contracts";
import { apiRequest } from "@/lib/api-client";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/assistant", label: "Assistant" },
  { href: "/conversations", label: "Conversations" },
  { href: "/memory", label: "Memory" },
  { href: "/emergency", label: "Emergency" },
  { href: "/devices", label: "Devices" },
  { href: "/settings", label: "Settings" },
] as const;

export function AppShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await apiRequest(API_ROUTES.auth.logout, { method: "POST" }).catch(() => undefined);
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-canvas text-[#F5F7FA]">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-6 overflow-x-auto">
            <Link href="/dashboard" className="shrink-0 text-sm font-semibold tracking-tight text-[#F5F7FA]">
              Hari Home AI
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-accent/15 text-accent"
                        : "text-[#A7B0C0] hover:bg-surface hover:text-[#F5F7FA]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="shrink-0 rounded-lg border border-white/10 bg-surface px-3 py-1.5 text-xs font-medium text-[#F5F7FA] hover:bg-elevated"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#A7B0C0]">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

