"use client";

import { useState, type FormEvent } from "react";
import { Clock, Plus, Power, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";

interface RoutineDraft {
  id: string;
  name: string;
  scheduleTime: string;
  repeat: "Daily" | "Weekdays" | "Weekends" | "Once";
  actionSummary: string;
  active: boolean;
}

export default function RoutinesPage() {
  const { notify } = useToast();
  const [routines, setRoutines] = useState<RoutineDraft[]>([]);
  const [name, setName] = useState("");
  const [scheduleTime, setScheduleTime] = useState("07:00");
  const [repeat, setRepeat] = useState<RoutineDraft["repeat"]>("Daily");
  const [actionSummary, setActionSummary] = useState("");

  function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    const item: RoutineDraft = {
      id: `${Date.now()}`,
      name: name.trim(),
      scheduleTime,
      repeat,
      actionSummary: actionSummary.trim() || "Voice reminder",
      active: true,
    };
    setRoutines((prev) => [item, ...prev]);
    setName("");
    setActionSummary("");
    notify(`Routine "${item.name}" added (session preview)`, "success");
  }

  return (
    <AppShell
      title="Routines & Reminders"
      subtitle="Schedule household reminders and daily routines."
    >
      <div className="rounded-2xl border border-status-warning/30 bg-status-warning/10 p-4 text-xs text-ink-primary">
        <strong>Backend Persistence Notice:</strong> Routines created here are currently held in
        your active browser session until the dedicated `/api/v1/routines` scheduler endpoint is
        enabled in the next backend release.
      </div>

      <form
        onSubmit={handleCreate}
        className="hari-card grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Routine name (e.g. Morning Aarti)"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <input
          type="time"
          value={scheduleTime}
          onChange={(e) => setScheduleTime(e.target.value)}
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <select
          value={repeat}
          onChange={(e) => setRepeat(e.target.value as RoutineDraft["repeat"])}
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        >
          <option value="Daily">Daily</option>
          <option value="Weekdays">Weekdays</option>
          <option value="Weekends">Weekends</option>
          <option value="Once">Once</option>
        </select>
        <input
          value={actionSummary}
          onChange={(e) => setActionSummary(e.target.value)}
          placeholder="Reminder note"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Routine</span>
        </button>
      </form>

      <section className="hari-card rounded-2xl p-6">
        {routines.length === 0 ? (
          <EmptyState
            title="No routines scheduled"
            description="Create a morning briefing, medicine reminder, or evening devotional routine above."
            icon={<Clock className="h-5 w-5" />}
          />
        ) : (
          <ul className="space-y-3">
            {routines.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/5 bg-elevated px-4 py-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink-primary">{r.name}</p>
                  <p className="text-xs text-ink-secondary">
                    {r.scheduleTime} · {r.repeat} · {r.actionSummary}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge tone={r.active ? "success" : "offline"} label={r.active ? "Active" : "Paused"} />
                  <button
                    type="button"
                    aria-label={r.active ? "Pause routine" : "Activate routine"}
                    onClick={() =>
                      setRoutines((prev) =>
                        prev.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)),
                      )
                    }
                    className="rounded-lg border border-white/10 bg-surface p-2 text-ink-secondary hover:text-ink-primary"
                  >
                    <Power className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete routine"
                    onClick={() => setRoutines((prev) => prev.filter((x) => x.id !== r.id))}
                    className="rounded-lg border border-white/10 bg-surface p-2 text-status-danger hover:bg-status-danger/10"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}

