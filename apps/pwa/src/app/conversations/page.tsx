"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import { API_ROUTES, type ConversationDTO, type MessageDTO } from "@hari-home-ai/api-contracts";
import type { PaginatedResponse } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function ConversationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ConversationDTO[]>([]);
  const [search, setSearch] = useState("");
  const [localeFilter, setLocaleFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<PaginatedResponse<ConversationDTO>>(API_ROUTES.conversations.root)
      .then((res) => setItems(res.items))
      .catch((err) => {
        if (err instanceof ApiRequestError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load conversations.");
      });
  }, [router]);

  const filtered = useMemo(
    () =>
      items.filter((c) => {
        const matchesLocale = localeFilter === "all" || c.locale === localeFilter;
        const matchesQuery =
          !search.trim() ||
          (c.title ?? "Untitled").toLowerCase().includes(search.trim().toLowerCase());
        return matchesLocale && matchesQuery;
      }),
    [items, search, localeFilter],
  );

  async function openConversation(id: string) {
    setSelectedId(id);
    const res = await apiRequest<PaginatedResponse<MessageDTO>>(
      API_ROUTES.conversations.messages(id),
    );
    setMessages(res.items);
  }

  return (
    <AppShell
      title="Conversations"
      subtitle="Search, filter by language, and inspect household message threads."
    >
      {error && <ErrorState message={error} />}

      <div className="hari-card flex flex-wrap gap-3 rounded-2xl p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="w-full rounded-xl border border-white/10 bg-elevated py-2.5 pl-10 pr-4 text-sm text-ink-primary placeholder:text-ink-muted"
          />
        </div>
        <select
          aria-label="Filter by language"
          value={localeFilter}
          onChange={(e) => setLocaleFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        >
          <option value="all">All languages</option>
          <option value="en-IN">English (IN)</option>
          <option value="gu-IN">ગુજરાતી (Gujarati)</option>
          <option value="hi-IN">हिन्दी (Hindi)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="hari-card rounded-2xl p-4">
          {filtered.length === 0 ? (
            <EmptyState
              title="No matching conversations"
              description="Adjust your search filter or start a new conversation in Voice Assistant."
              icon={<MessageSquare className="h-5 w-5" />}
            />
          ) : (
            <ul className="space-y-2">
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void openConversation(c.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm transition ${
                      selectedId === c.id
                        ? "border border-accent/40 bg-accent/15 text-ink-primary"
                        : "border border-white/5 bg-elevated text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    <span className="truncate font-medium">{c.title ?? "Untitled"}</span>
                    <span className="ml-2 shrink-0 rounded-md bg-white/5 px-2 py-0.5 text-[11px]">
                      {c.locale}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="hari-card rounded-2xl p-6 md:col-span-2">
          {!selectedId ? (
            <EmptyState
              title="Select a conversation"
              description="Choose a thread on the left to inspect all user prompts and Hari replies."
            />
          ) : messages.length === 0 ? (
            <EmptyState
              title="Empty conversation"
              description="No messages stored in this thread."
            />
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-4 py-3 text-sm ${
                    m.role === "USER"
                      ? "ml-6 border border-accent/25 bg-accent/15"
                      : "mr-6 border border-white/5 bg-elevated"
                  }`}
                >
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {m.role} · {new Date(m.createdAt).toLocaleTimeString()}
                  </p>
                  <p className="whitespace-pre-wrap text-ink-primary">{m.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
