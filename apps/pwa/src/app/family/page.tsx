"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  API_ROUTES,
  type AuthUserDTO,
  type HouseholdMemberDTO,
  type HouseholdSummaryDTO,
} from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function FamilyPage() {
  const router = useRouter();
  const [me, setMe] = useState<AuthUserDTO | null>(null);
  const [households, setHouseholds] = useState<HouseholdSummaryDTO[]>([]);
  const [members, setMembers] = useState<HouseholdMemberDTO[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "ADULT" | "CHILD" | "GUEST">("ADULT");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const [user, hh] = await Promise.all([
        apiRequest<AuthUserDTO>(API_ROUTES.auth.me),
        apiRequest<HouseholdSummaryDTO[]>(API_ROUTES.households.root),
      ]);
      setMe(user);
      setHouseholds(hh);
      if (user.activeHouseholdId) {
        const mems = await apiRequest<HouseholdMemberDTO[]>(
          API_ROUTES.households.members(user.activeHouseholdId),
        );
        setMembers(mems);
      }
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load family profiles.");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSwitchHousehold(householdId: string) {
    setError(null);
    try {
      await apiRequest(API_ROUTES.auth.switchHousehold, {
        method: "POST",
        body: JSON.stringify({ householdId }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to switch household.");
    }
  }

  async function handleAddMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!me?.activeHouseholdId) return;
    setError(null);
    try {
      await apiRequest(API_ROUTES.households.members(me.activeHouseholdId), {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          role,
          nickname: nickname.trim() || undefined,
        }),
      });
      setEmail("");
      setNickname("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add member.");
    }
  }

  async function handleRemove(memberId: string) {
    if (!me?.activeHouseholdId) return;
    setError(null);
    try {
      await apiRequest(`${API_ROUTES.households.members(me.activeHouseholdId)}/${memberId}`, {
        method: "DELETE",
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove member.");
    }
  }

  return (
    <AppShell
      title="Family Profiles"
      subtitle="Manage household members, roles, and switch between households."
    >
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]"
        >
          {error}
        </p>
      )}

      {households.length > 1 && (
        <section className="rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
            Switch Household
          </h2>
          <div className="flex flex-wrap gap-2">
            {households.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => void handleSwitchHousehold(h.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                  h.id === me?.activeHouseholdId
                    ? "bg-accent text-white"
                    : "border border-white/10 bg-elevated text-[#A7B0C0] hover:text-white"
                }`}
              >
                {h.name} ({h.role})
              </button>
            ))}
          </div>
        </section>
      )}

      <form
        onSubmit={handleAddMember}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-surface p-6 sm:grid-cols-4"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Registered user email"
          className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm text-[#F5F7FA]"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as "ADMIN" | "ADULT" | "CHILD" | "GUEST")}
          className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm text-[#F5F7FA]"
        >
          <option value="ADULT">Adult</option>
          <option value="CHILD">Child</option>
          <option value="GUEST">Guest</option>
          <option value="ADMIN">Admin</option>
        </select>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Nickname (optional)"
          className="rounded-lg border border-white/10 bg-elevated px-3 py-2 text-sm text-[#F5F7FA]"
        />
        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Add Member
        </button>
      </form>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Household Members
        </h2>
        <ul className="space-y-2">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-[#F5F7FA]">
                  {m.nickname ? `${m.nickname} (${m.displayName})` : m.displayName}
                </p>
                <p className="text-xs text-[#A7B0C0]">
                  {m.email} · {m.role}
                </p>
              </div>
              {m.role !== "OWNER" && (
                <button
                  type="button"
                  onClick={() => void handleRemove(m.id)}
                  className="text-xs text-status-danger hover:underline"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
