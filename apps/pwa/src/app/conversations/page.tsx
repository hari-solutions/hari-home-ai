"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  API_ROUTES,
  type ConversationDTO,
  type MessageDTO,
} from "@hari-home-ai/api-contracts";
import type { PaginatedResponse } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function ConversationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ConversationDTO[]>([]);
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

  async function openConversation(id: string) {
    setSelectedId(id);
    const res = await apiRequest<PaginatedResponse<MessageDTO>>(
      API_ROUTES.conversations.messages(id),
    );
    setMessages(res.items);
  }

  return (
    <AppShell title="Conversations" subtitle="Select any conversation to inspect its full message history.">
      {error && (
        <p role="alert" className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-white/10 bg-surface p-4">
          {items.length === 0 ? (
            <p className="p-2 text-sm text-[#A7B0C0]">No conversations yet.</p>
          ) : (
            <ul className="space-y-2">
              {items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void openConversation(c.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm transition ${
                      selectedId === c.id
                        ? "bg-accent/15 text-accent"
                        : "bg-elevated text-[#F5F7FA] hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate font-medium">{c.title ?? "Untitled"}</span>
                    <span className="ml-2 shrink-0 text-xs text-[#6E7787]">{c.locale}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-surface p-6 md:col-span-2">
          {!selectedId ? (
            <p className="text-sm text-[#A7B0C0]">Select a conversation on the left to view messages.</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-[#A7B0C0]">No messages in this conversation.</p>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg px-4 py-2.5 text-sm ${
                    m.role === "USER" ? "ml-8 bg-accent/20" : "mr-8 bg-elevated"
                  }`}
                >
                  <p className="mb-0.5 text-[11px] uppercase tracking-wider text-[#6E7787]">
                    {m.role}
                  </p>
                  <p className="whitespace-pre-wrap text-[#F5F7FA]">{m.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
