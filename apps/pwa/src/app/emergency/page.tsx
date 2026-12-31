"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PhoneCall, ShieldAlert, Trash2 } from "lucide-react";
import {
  API_ROUTES,
  type EmergencyContactDTO,
  type EmergencyEventDTO,
} from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function EmergencyPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [contacts, setContacts] = useState<EmergencyContactDTO[]>([]);
  const [events, setEvents] = useState<EmergencyEventDTO[]>([]);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [phoneE164, setPhoneE164] = useState("");
  const [priority, setPriority] = useState(1);
  const [confirmTriggerOpen, setConfirmTriggerOpen] = useState(false);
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
        body: JSON.stringify({ name, relationship, phoneE164, priority }),
      });
      setName("");
      setRelationship("");
      setPhoneE164("");
      notify("Emergency contact saved (AES-256-GCM encrypted)", "success");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add contact.");
    }
  }

  async function handleDeleteContact(id: string) {
    await apiRequest(API_ROUTES.emergency.contactById(id), { method: "DELETE" });
    notify("Emergency contact removed", "info");
    await refresh();
  }

  async function handleConfirmTrigger() {
    setConfirmTriggerOpen(false);
    try {
      await apiRequest(API_ROUTES.emergency.events, {
        method: "POST",
        body: JSON.stringify({ payload: { source: "pwa" } }),
      });
      notify("Emergency event recorded and household notified", "error");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to trigger emergency event.");
    }
  }

  return (
    <AppShell
      title="Emergency Management"
      subtitle="Encrypted contacts, escalation priorities, and India 112 direct dial."
    >
      {/* India 112 Banner + Confirmed SOS Trigger */}
      <section className="hari-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border-status-danger/35 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-status-danger/20 text-status-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink-primary">
              National Emergency Helpline (India): 112
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              For immediate life-threatening emergencies, dial 112 directly from your phone.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 rounded-xl border border-status-danger/40 bg-status-danger/15 px-4 py-2.5 text-sm font-semibold text-status-danger hover:bg-status-danger/25"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>Call 112</span>
          </a>
          <button
            type="button"
            onClick={() => setConfirmTriggerOpen(true)}
            className="rounded-xl bg-status-danger px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Trigger Household Alert
          </button>
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={() => void refresh()} />}

      <form
        onSubmit={handleAddContact}
        className="hari-card grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contact name"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <input
          required
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          placeholder="Category / Relationship"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <input
          required
          value={phoneE164}
          onChange={(e) => setPhoneE164(e.target.value)}
          placeholder="+919876543210"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(Number(e.target.value))}
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        >
          <option value={1}>Priority 1 (Primary)</option>
          <option value={2}>Priority 2 (Backup)</option>
          <option value={3}>Priority 3</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Add Contact
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hari-card space-y-3 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-ink-primary">Emergency Contacts</h2>
          {contacts.length === 0 ? (
            <EmptyState
              title="No emergency contacts"
              description="Add primary and backup household contacts above. Phone numbers are encrypted at rest."
            />
          ) : (
            <ul className="space-y-2.5">
              {contacts.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-elevated px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink-primary">{c.name}</p>
                    <p className="text-xs text-ink-secondary">
                      {c.relationship} · {c.phoneE164}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      tone={c.priority === 1 ? "danger" : "info"}
                      label={c.priority === 1 ? "Primary" : `P${c.priority}`}
                    />
                    <a
                      href={`tel:${c.phoneE164}`}
                      aria-label={`Call ${c.name}`}
                      className="rounded-lg border border-white/10 bg-surface p-2 text-accent-cyan hover:bg-white/10"
                    >
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => void handleDeleteContact(c.id)}
                      className="rounded-lg border border-white/10 bg-surface p-2 text-status-danger hover:bg-status-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="hari-card space-y-3 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-ink-primary">Emergency Event History</h2>
          {events.length === 0 ? (
            <EmptyState
              title="No emergency events"
              description="Triggered household alerts and resolution timestamps appear here."
            />
          ) : (
            <ul className="space-y-2.5">
              {events.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-elevated px-4 py-3 text-sm"
                >
                  <StatusBadge
                    tone={ev.status === "TRIGGERED" ? "danger" : "success"}
                    label={ev.status}
                  />
                  <span className="text-xs text-ink-secondary">
                    {new Date(ev.triggeredAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmTriggerOpen}
        title="Trigger Household Emergency Alert?"
        description="This records an emergency event in your household audit log and alerts connected household members immediately."
        confirmLabel="Yes, Trigger Alert"
        danger
        onConfirm={() => void handleConfirmTrigger()}
        onCancel={() => setConfirmTriggerOpen(false)}
      />
    </AppShell>
  );
}
