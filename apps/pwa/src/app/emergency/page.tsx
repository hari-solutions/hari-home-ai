"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type EmergencyContactDTO, type EmergencyEventDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function EmergencyPage() {
  const router = useRouter();
  const [contacts, setContacts] = useState<EmergencyContactDTO[]>([]);
  const [events, setEvents] = useState<EmergencyEventDTO[]>([]);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const [c, ev] = await Promise.all([
        apiRequest<EmergencyContactDTO[]>(API_ROUTES.emergency.contacts),
        apiRequest<EmergencyEventDTO[]>(API_ROUTES.emergency.events),
      ]);
      setContacts(c);
      setEvents(ev);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load emergency data.");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(API_ROUTES.emergency.contacts, {
        method: "POST",
        body: JSON.stringify({ name, relationship, phoneE164, priority: 1 }),
      });
      setName("");
      setRelationship("");
      setPhoneE164("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add contact.");
    }
  }

  async function handleTriggerEvent() {
    await apiRequest(API_ROUTES.emergency.events, {
      method: "POST",
      body: JSON.stringify({ payload: { source: "pwa" } }),
    });
    await refresh();
  }

  return (
    <AppShell title="Emergency" subtitle="Phone numbers are encrypted at rest with AES-256-GCM.">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void handleTriggerEvent()}
          className="rounded-lg bg-status-danger px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Trigger Emergency Event
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]">
          {error}
        </p>
      )}

      <form onSubmit={handleAddContact} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-surface p-6 sm:grid-cols-4">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name" className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm" />
        <input required value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Relationship" className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm" />
        <input required value={phoneE164} onChange={(e) => setPhoneE164(e.target.value)} placeholder="+919876543210" className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover">Add Contact</button>
      </form>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">Contacts</h2>
        {contacts.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No emergency contacts configured.</p>
        ) : (
          <ul className="space-y-2">
            {contacts.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-[#F5F7FA]">{c.name}</p>
                  <p className="text-xs text-[#A7B0C0]">{c.relationship} · {c.phoneE164}</p>
                </div>
                <span className="text-xs text-[#6E7787]">P{c.priority}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">Recent Events</h2>
        {events.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No emergency events recorded.</p>
        ) : (
          <ul className="space-y-2">
            {events.map((ev) => (
              <li key={ev.id} className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm">
                <span className="font-medium text-[#F5F7FA]">{ev.status}</span>
                <span className="text-xs text-[#6E7787]">{new Date(ev.triggeredAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}

