"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Camera,
  ChevronRight,
  Keyboard,
  Layers,
  Mic,
  Monitor,
  Music,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  API_ROUTES,
  type AuthUserDTO,
  type ConversationDTO,
  type EmergencyContactDTO,
  type HouseholdMemberDTO,
} from "@hari-home-ai/api-contracts";
import type { AiNodeHealthSnapshot, PaginatedResponse } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { HariOrb } from "@/components/HariOrb";
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

const HOME_TILES = [
  {
    href: "/family",
    label: "Family",
    icon: Users,
    iconColor: "text-accent-cyan",
    bgTint: "from-[#35C9FF]/15 via-[#141B2A]/85 to-[#141B2A]/95 hover:border-accent-cyan/40",
  },
  {
    href: "/emergency",
    label: "Emergency",
    icon: ShieldAlert,
    iconColor: "text-status-danger",
    bgTint: "from-[#F05265]/18 via-[#1A1526]/85 to-[#141B2A]/95 hover:border-status-danger/45",
  },
  {
    href: "/media",
    label: "Media",
    icon: Music,
    iconColor: "text-accent-purple-soft",
    bgTint: "from-[#8257F5]/18 via-[#17182E]/85 to-[#141B2A]/95 hover:border-accent-purple/45",
  },
  {
    href: "/routines",
    label: "Routines",
    icon: CalendarClock,
    iconColor: "text-accent-hover",
    bgTint: "from-[#3686F5]/15 via-[#141B2A]/85 to-[#141B2A]/95 hover:border-accent/40",
  },
  {
    href: "/memory",
    label: "Memory",
    icon: Layers,
    iconColor: "text-status-success",
    bgTint: "from-[#20C997]/15 via-[#141B2A]/85 to-[#141B2A]/95 hover:border-status-success/40",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    iconColor: "text-ink-secondary",
    bgTint: "from-white/10 via-[#141B2A]/85 to-[#141B2A]/95 hover:border-white/25",
  },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [membersCount, setMembersCount] = useState(0);
  const [contactsCount, setContactsCount] = useState(0);
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [aiNodes, setAiNodes] = useState<AiNodeHealthSnapshot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const me = await apiRequest<AuthUserDTO>(API_ROUTES.auth.me);
      setUser(me);

      const [mems, contacts, convos, nodes] = await Promise.all([
        me.activeHouseholdId
          ? apiRequest<HouseholdMemberDTO[]>(API_ROUTES.households.members(me.activeHouseholdId)).catch(
              () => [],
            )
          : Promise.resolve([]),
        apiRequest<EmergencyContactDTO[]>(API_ROUTES.emergency.contacts).catch(() => []),
        apiRequest<PaginatedResponse<ConversationDTO>>(API_ROUTES.conversations.root).catch(() => ({
          items: [],
          nextCursor: null,
          hasMore: false,
        })),
        apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes).catch(() => []),
      ]);

      setMembersCount(mems.length);
      setContactsCount(contacts.length);
      setConversations(convos.items.slice(0, 4));
      setAiNodes(nodes);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load home workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const anyOnline = aiNodes.some((n) => n.status === "ONLINE");
  const providerSummary =
    aiNodes.length > 0
      ? `${aiNodes.map((n) => n.name.replace("Cloud AI (", "").replace(")", "")).join(" · ")} · Gujarati · Hindi · English`
      : "Cloud AI Offline · Configure OpenAI or Gemini";

  return (
    <AppShell
      title={user ? `Welcome, ${user.displayName}` : "Hari Home AI"}
      subtitle="Your Home Assistant"
    >
      {error && <ErrorState message={error} onRetry={() => void loadDashboard()} />}

      {loading ? (
        <SkeletonLoader rows={4} />
      ) : (
        <div className="space-y-8">
          {/* Iconic Center Hero: Luminous Waveform Orb + "Hey Hari" + 3 Voice Controls */}
          <section className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#101629]/80 via-[#0B0F19]/90 to-[#0B0F19] px-6 py-10 text-center shadow-card">
            <HariOrb state={anyOnline ? "idle" : "offline"} size="lg" showLabel={false} />

            <h2 className="mt-6 text-3xl font-bold tracking-tight text-ink-primary sm:text-4xl">
              Hey Hari
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary sm:text-base">
              How can I help you today?
            </p>

            {/* Keyboard · Glowing Mic · Camera Action Row */}
            <div className="mt-7 flex items-center justify-center gap-6">
              <Link
                href="/assistant"
                aria-label="Type a message to Hari"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-surface/80 text-ink-secondary transition hover:border-accent-cyan/50 hover:text-ink-primary"
              >
                <Keyboard className="h-5 w-5" aria-hidden="true" />
              </Link>

              <Link
                href="/assistant"
                aria-label="Speak to Hari"
                className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-accent-cyan/80 bg-gradient-to-b from-accent to-accent-purple text-white shadow-[0_0_45px_rgba(54,134,245,0.65)] transition hover:scale-105"
              >
                <Mic className="h-8 w-8" aria-hidden="true" />
              </Link>

              <Link
                href="/media"
                aria-label="Open Media and Visuals"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-surface/80 text-ink-secondary transition hover:border-accent-purple/50 hover:text-ink-primary"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* 2x3 Luminous Tinted Feature Grid (3 columns on mobile & desktop, full width) */}
          <section aria-label="Household shortcuts" className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
            {HOME_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className={`group flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-b ${tile.bgTint} px-3 py-5 text-center shadow-card backdrop-blur-md transition`}
                >
                  <Icon className={`h-6 w-6 ${tile.iconColor} transition group-hover:scale-110`} aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-primary sm:text-sm">
                    <span>{tile.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-muted transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </section>

          {/* Live Cloud AI Status Pill Banner (matching bottom pill in reference UI) */}
          <Link
            href="/ai-connection"
            className="hari-card group flex items-center justify-between gap-4 rounded-2xl px-5 py-4 transition hover:border-status-success/40"
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  anyOnline
                    ? "bg-status-success/15 text-status-success shadow-[0_0_24px_rgba(32,201,151,0.3)]"
                    : "bg-white/5 text-ink-muted"
                }`}
              >
                <Monitor className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink-primary">
                  {anyOnline ? "Cloud AI Online" : "Cloud AI Offline"}
                </p>
                <p className="text-xs text-ink-secondary">{providerSummary}</p>
              </div>
            </div>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink-primary"
              aria-hidden="true"
            />
          </Link>

          {/* Desktop Workspace Summary Row: Recent Conversations + Household Counts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="hari-card space-y-3 rounded-2xl p-6 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-primary">Recent Conversations</h3>
                <Link href="/conversations" className="text-xs font-medium text-accent-cyan hover:underline">
                  View all
                </Link>
              </div>
              {conversations.length === 0 ? (
                <EmptyState
                  title="No conversations yet"
                  description="Tap the glowing microphone above to start talking with Hari."
                />
              ) : (
                <ul className="space-y-2">
                  {conversations.map((c) => (
                    <li key={c.id}>
                      <Link
                        href="/conversations"
                        className="flex items-center justify-between rounded-xl border border-white/5 bg-elevated/80 px-4 py-3 text-sm transition hover:border-accent/30"
                      >
                        <span className="truncate font-medium text-ink-primary">
                          {c.title ?? "Untitled conversation"}
                        </span>
                        <span className="ml-3 shrink-0 rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-ink-secondary">
                          {c.locale}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="hari-card flex flex-col justify-between space-y-4 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-ink-primary">Household Snapshot</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-xl border border-white/5 bg-elevated px-4 py-3">
                  <dt className="text-ink-secondary">Family Members</dt>
                  <dd className="font-semibold text-ink-primary">{membersCount}</dd>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/5 bg-elevated px-4 py-3">
                  <dt className="text-ink-secondary">Emergency Contacts</dt>
                  <dd className="font-semibold text-ink-primary">{contactsCount}</dd>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/5 bg-elevated px-4 py-3">
                  <dt className="text-ink-secondary">Active AI Providers</dt>
                  <dd className="font-semibold text-status-success">{aiNodes.length}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
