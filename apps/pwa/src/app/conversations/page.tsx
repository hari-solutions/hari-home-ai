"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type ConversationDTO } from "@hari-home-ai/api-contracts";
import type { PaginatedResponse } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function ConversationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ConversationDTO[]>([]);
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

  return (
    <AppShell title="Conversations" subtitle="Household conversation history stored in PostgreSQL.">
      {error && (
        <p role="alert" className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]">
          {error}
        </p>
      )}
      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        {items.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No conversations yet.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <span className="font-medium text-[#F5F7FA]">{c.title ?? "Untitled conversation"}</span>
                <span className="text-xs text-[#6E7787]">{c.locale}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}

