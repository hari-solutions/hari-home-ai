"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, LogOut, Menu, UserCircle, Wifi, WifiOff, X } from "lucide-react";
import { API_ROUTES } from "@hari-home-ai/api-contracts";
import { apiRequest } from "@/lib/api-client";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PRIMARY_NAV, SECONDARY_NAV } from "./Sidebar";

export function HeaderBar({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  async function handleLogout() {
    await apiRequest(API_ROUTES.auth.logout, { method: "POST" }).catch(() => undefined);
    router.push("/login");
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-canvas/85 px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-surface text-ink-primary lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs text-ink-secondary sm:text-sm">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <StatusBadge
                tone={online ? "success" : "danger"}
                label={online ? "Connected" : "Offline"}
                icon={online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              />
            </div>
            <Link
              href="/devices"
              aria-label="Notifications and devices"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-surface text-ink-secondary hover:text-ink-primary"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/account"
              aria-label="Account profile"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-surface text-ink-secondary hover:text-ink-primary"
            >
              <UserCircle className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-surface px-3 text-xs font-medium text-ink-primary hover:bg-elevated"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet full destination drawer so all secondary modules remain discoverable */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col border-r border-white/10 bg-surface p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-sm font-semibold text-ink-primary">Hari Home AI</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="flex-1 space-y-1 overflow-y-auto">
              {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-secondary hover:bg-white/5 hover:text-ink-primary"
                    >
                      <Icon className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

