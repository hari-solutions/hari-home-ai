"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageSquare, Users, LayoutGrid } from "lucide-react";
import { HariOrb } from "@/components/HariOrb";

export function MobileNavigation() {
  const pathname = usePathname();

  const linkClass = (href: string) =>
    `flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition ${
      pathname === href ? "text-accent-cyan" : "text-ink-secondary hover:text-ink-primary"
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-surface/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
        <li>
          <Link href="/dashboard" aria-current={pathname === "/dashboard" ? "page" : undefined} className={linkClass("/dashboard")}>
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </li>
        <li>
          <Link href="/conversations" aria-current={pathname === "/conversations" ? "page" : undefined} className={linkClass("/conversations")}>
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
            <span>Conversations</span>
          </Link>
        </li>
        <li className="flex justify-center">
          <Link
            href="/assistant"
            aria-label="Open Hari Voice Assistant"
            className="-mt-6 rounded-full transition hover:scale-105"
          >
            <HariOrb state="idle" size="sm" showLabel={false} />
          </Link>
        </li>
        <li>
          <Link href="/family" aria-current={pathname === "/family" ? "page" : undefined} className={linkClass("/family")}>
            <Users className="h-5 w-5" aria-hidden="true" />
            <span>People</span>
          </Link>
        </li>
        <li>
          <Link href="/settings" aria-current={pathname === "/settings" ? "page" : undefined} className={linkClass("/settings")}>
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            <span>More</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
