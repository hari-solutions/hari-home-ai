"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, LogOut, User, Wifi, WifiOff, X } from "lucide-react";
import { API_ROUTES, type AuthUserDTO } from "@hari-home-ai/api-contracts";
import { apiRequest } from "@/lib/api-client";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BrandLogo } from "@/components/BrandLogo";
import { PRIMARY_NAV, SECONDARY_NAV } from "./Sidebar";

function getInitials(name?: string | null): string {
  if (!name) return "";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function HeaderBar({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [online, setOnline] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<AuthUserDTO | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);

    apiRequest<AuthUserDTO>(API_ROUTES.auth.me)
      .then((me) => setUser(me))
      .catch(() => undefined);

    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  async function handleLogout() {
    setMenuOpen(false);
    await apiRequest(API_ROUTES.auth.logout, { method: "POST" }).catch(() => undefined);
    router.push("/login");
  }

  const initials = getInitials(user?.displayName);

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/5 bg-canvas/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8 xl:px-10">
        <div className="flex w-full items-center justify-between gap-4">
          {/* Mobile / Tablet: Brand Logo + "Hari Home AI" */}
          <Link href="/dashboard" className="min-w-0 lg:hidden">
            <BrandLogo size="md" showSubtitle />
          </Link>

          {/* Desktop: Page Title & Subtitle (BrandLogo is in the left Sidebar) */}
          <div className="hidden min-w-0 lg:block">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-ink-primary">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-sm text-ink-secondary">{subtitle}</p>
            )}
          </div>

          {/* Right Controls: Live Status (desktop), sleek Notification Bell, Merged Profile+Menu Avatar */}
          <div className="flex shrink-0 items-center gap-3">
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
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.04] text-ink-primary ring-1 ring-white/10 transition hover:bg-white/10 hover:ring-accent-cyan/40"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-status-danger ring-2 ring-canvas"
              />
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open profile and navigation menu"
              aria-expanded={menuOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-accent-cyan/30 via-accent/30 to-accent-purple/40 text-xs font-semibold tracking-wide text-ink-primary shadow-[0_0_20px_rgba(53,201,255,0.25)] ring-1 ring-accent-cyan/50 transition hover:scale-105 hover:ring-accent-cyan"
            >
              {initials ? (
                <span>{initials}</span>
              ) : (
                <User className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Unified Profile + Navigation Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Profile and navigation menu"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="flex h-full w-80 max-w-[85vw] flex-col border-l border-white/10 bg-surface/95 p-5 backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <BrandLogo size="sm" showSubtitle />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-ink-secondary hover:bg-white/10 hover:text-ink-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {user && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-elevated/80 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-cyan/30 to-accent-purple/40 text-xs font-bold text-ink-primary ring-1 ring-accent-cyan/40">
                  {initials || <User className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {user.displayName}
                  </p>
                  <p className="truncate text-xs text-ink-secondary">{user.email}</p>
                </div>
              </div>
            )}

            <nav aria-label="Menu links" className="mt-4 flex-1 overflow-y-auto">
              <ul className="space-y-1">
                {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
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
            </nav>

            <div className="border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 px-4 py-2.5 text-sm font-medium text-status-danger transition hover:bg-status-danger/20"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
