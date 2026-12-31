"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Clock, Plus, Power, Trash2 } from "lucide-react";
import { API_ROUTES, type RoutineDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function RoutinesPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [routines, setRoutines] = useState<RoutineDTO[]>([]);
  const [name, setName] = useState("");
  const [scheduleTime, setScheduleTime] = useState("07:00");
  const [repeatRule, setRepeatRule] = useState<RoutineDTO["repeatRule"]>("Daily");
  const [actionSummary, setActionSummary] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const data = await apiRequest<RoutineDTO[]>(API_ROUTES.routines.root);
      setRoutines(data);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load routines.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await apiRequest(API_ROUTES.routines.root, {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          scheduleTime,
          repeatRule,
          actionSummary: actionSummary.trim() || "Voice reminder",
        }),
      });
      setName("");
      setActionSummary("");
      notify("Routine saved to household schedule", "success");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save routine.");
    }
  }

  async function handleToggle(routine: RoutineDTO) {
    await apiRequest(API_ROUTES.routines.byId(routine.id), {
      method: "PATCH",
      body: JSON.stringify({ isActive: !routine.isActive }),
    });
    notify(`Routine ${routine.isActive ? "paused" : "activated"}`, "info");
    await refresh();
  }

  async function handleDelete(id: string) {
    await apiRequest(API_ROUTES.routines.byId(id), { method: "DELETE" });
    notify("Routine deleted", "info");
    await refresh();
  }

  return (
    <AppShell
      title="Routines & Reminders"
      subtitle="Persistent household schedules isolated via PostgreSQL Row-Level Security."
    >
      {error && <ErrorState message={error} onRetry={() => void refresh()} />}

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
          value={repeatRule}
          onChange={(e) => setRepeatRule(e.target.value as RoutineDTO["repeatRule"])}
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
        {loading ? (
          <SkeletonLoader rows={3} />
        ) : routines.length === 0 ? (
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
                    {r.scheduleTime} · {r.repeatRule} · {r.actionSummary}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge
                    tone={r.isActive ? "success" : "offline"}
                    label={r.isActive ? "Active" : "Paused"}
                  />
                  <button
                    type="button"
                    aria-label={r.isActive ? "Pause routine" : "Activate routine"}
                    onClick={() => void handleToggle(r)}
                    className="rounded-lg border border-white/10 bg-surface p-2 text-ink-secondary hover:text-ink-primary"
                  >
                    <Power className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete routine"
                    onClick={() => void handleDelete(r.id)}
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
