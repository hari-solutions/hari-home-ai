"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type MemoryItemDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function MemoryPage() {
  const router = useRouter();
  const [items, setItems] = useState<MemoryItemDTO[]>([]);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const data = await apiRequest<MemoryItemDTO[]>(API_ROUTES.memory.root);
      setItems(data);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load memory items.");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(API_ROUTES.memory.root, {
        method: "POST",
        body: JSON.stringify({ scope: "household", key: key.trim(), value: value.trim() }),
      });
      setKey("");
      setValue("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save memory item.");
    }
  }

  async function handleDelete(id: string) {
    await apiRequest(API_ROUTES.memory.byId(id), { method: "DELETE" });
    await refresh();
  }

  return (
    <AppShell
      title="Memory"
      subtitle="Encrypted at rest using AES-256-GCM and isolated per household via RLS."
    >
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-surface p-6 sm:grid-cols-3"
      >
        <input
          required
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="Key (e.g. wifi_guest_note)"
          className="rounded-lg border border-white/10 bg-elevated px-3.5 py-2 text-sm text-[#F5F7FA]"
        />
        <input
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Value"
          className="rounded-lg border border-white/10 bg-elevated px-3.5 py-2 text-sm text-[#F5F7FA]"
        />
        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Save Memory
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]"
        >
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        {items.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No household memory items stored.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#F5F7FA]">{item.key}</p>
                  <p className="text-xs text-[#A7B0C0]">{item.value}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="text-xs text-status-danger hover:underline"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
