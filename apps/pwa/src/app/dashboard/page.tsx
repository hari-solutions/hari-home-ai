"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Cpu,
  MessageSquare,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Lock,
  Music,
  Clock,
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
import { MetricCard } from "@/components/ui/MetricCard";
import { QuickActionCard } from "@/components/ui/QuickActionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

function getDynamicGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [membersCount, setMembersCount] = useState<number>(0);
  const [contactsCount, setContactsCount] = useState<number>(0);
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
          ? apiRequest<HouseholdMemberDTO[]>(
              API_ROUTES.households.members(me.activeHouseholdId),
            ).catch(() => [])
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
      setError(err instanceof Error ? err.message : "Failed to load household dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const anyNodeOnline = aiNodes.some((n) => n.status === "ONLINE");

  return (
    <AppShell
      title={loading ? "Dashboard" : `${getDynamicGreeting()}, ${user?.displayName ?? "Member"}`}
      subtitle="Live household overview, AI node status, and quick actions."
    >
      {error && <ErrorState message={error} onRetry={() => void loadDashboard()} />}

      {loading ? (
        <SkeletonLoader rows={4} />
      ) : (
        <>
          {/* KPI Metric Grid */}
          <section
            aria-label="Household metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Family Members"
              value={membersCount}
              sublabel="Active household profiles"
              icon={<Users className="h-5 w-5" />}
              accent="blue"
            />
            <MetricCard
              label="Emergency Contacts"
              value={contactsCount}
              sublabel="AES-256-GCM encrypted"
              icon={<ShieldAlert className="h-5 w-5" />}
              accent="danger"
            />
            <MetricCard
              label="Conversations"
              value={conversations.length}
              sublabel="Recent multilingual threads"
              icon={<MessageSquare className="h-5 w-5" />}
              accent="purple"
            />
            <MetricCard
              label="Cloud AI Status"
              value={anyNodeOnline ? "Online" : "Offline"}
              sublabel={`${aiNodes.length} active cloud provider${aiNodes.length === 1 ? "" : "s"}`}
              icon={<Cpu className="h-5 w-5" />}
              accent={anyNodeOnline ? "success" : "cyan"}
            />
          </section>

          {/* Central Hari Assistant Hero Card */}
          <section className="hari-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
              <div className="flex flex-col items-center justify-center py-4">
                <HariOrb state={anyNodeOnline ? "idle" : "offline"} size="lg" />
              </div>
              <div className="space-y-4">
                <StatusBadge
                  tone={anyNodeOnline ? "success" : "offline"}
                  label={anyNodeOnline ? "Cloud AI Ready (24/7)" : "Cloud AI Offline"}
                />
                <h2 className="text-2xl font-semibold tracking-tight text-ink-primary">
                  Speak with Hari in English, Gujarati, or Hindi
                </h2>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {anyNodeOnline
                    ? "Your 24/7 Cloud AI providers (OpenAI & Google Gemini) are connected with automatic failover. Launch the voice assistant for push-to-talk or text sessions."
                    : "No Cloud AI API key is currently configured on your VPS. Add OpenAI or Gemini credentials to enable 24/7 cloud inference."}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href="/assistant"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent to-accent-purple px-5 py-2.5 text-sm font-medium text-white shadow-glow-blue transition hover:opacity-95"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Open Voice Assistant</span>
                  </Link>
                  <Link
                    href="/ai-connection"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-elevated px-4 py-2.5 text-sm font-medium text-ink-primary hover:bg-surface-hover"
                  >
                    <Cpu className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <span>AI Connection</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Quick Actions */}
          <section aria-label="Quick actions" className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <QuickActionCard
                href="/family"
                title="Family Profiles"
                description="Add members & roles"
                icon={<Users className="h-5 w-5" />}
              />
              <QuickActionCard
                href="/emergency"
                title="Emergency Panel"
                description="Contacts & India 112"
                icon={<ShieldAlert className="h-5 w-5" />}
              />
              <QuickActionCard
                href="/media"
                title="Media & Stories"
                description="Audio, stories & devotional"
                icon={<Music className="h-5 w-5" />}
              />
              <QuickActionCard
                href="/routines"
                title="Routines"
                description="Daily schedules & reminders"
                icon={<Clock className="h-5 w-5" />}
              />
            </div>
          </section>

          {/* Recent Conversations + Smart, Secure & Personal */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="hari-card space-y-4 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink-primary">Recent Conversations</h2>
                <Link
                  href="/conversations"
                  className="text-xs font-medium text-accent-cyan hover:underline"
                >
                  View all
                </Link>
              </div>
              {conversations.length === 0 ? (
                <EmptyState
                  title="No conversations yet"
                  description="Start a voice or text session with Hari to see your household history here."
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

            <section className="hari-card space-y-4 rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-ink-primary">
                Smart, Secure &amp; Personal
              </h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-elevated/70 p-3.5">
                  <Sparkles
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink-primary">24/7 Cloud AI Failover</p>
                    <p className="text-xs text-ink-secondary">
                      OpenAI and Google Gemini run directly from your VPS — always available with no
                      local PC required.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-elevated/70 p-3.5">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink-primary">
                      PostgreSQL 17 Row-Level Security
                    </p>
                    <p className="text-xs text-ink-secondary">
                      Every household table and personal memory item is strictly isolated at the
                      database layer.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-elevated/70 p-3.5">
                  <Lock
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent-purple-soft"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink-primary">HttpOnly Cookie Sessions</p>
                    <p className="text-xs text-ink-secondary">
                      No authentication secrets in localStorage; immediate session revocation on
                      logout.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </AppShell>
  );
}
