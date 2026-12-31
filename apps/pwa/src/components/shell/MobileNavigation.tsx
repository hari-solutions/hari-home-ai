"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Mic, Users, ShieldAlert, Settings } from "lucide-react";

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/assistant", label: "Hari", icon: Mic },
  { href: "/family", label: "Family", icon: Users },
  { href: "/emergency", label: "Emergency", icon: ShieldAlert },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-surface/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {MOBILE_NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition ${
                  active
                    ? "bg-accent/15 text-accent-cyan"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
