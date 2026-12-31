"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type AuditLogDTO, type ConsentRecordDTO } from "@hari-home-ai/api-contracts";
import type { PaginatedResponse } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

const CONSENT_SCOPES = [
  { key: "voice_processing", label: "Local voice recognition & speech synthesis" },
  { key: "memory_storage", label: "Encrypted household memory storage" },
  { key: "emergency_alerts", label: "Emergency alert notifications" },
  { key: "push_notifications", label: "Browser push notifications" },
] as const;

export default function PrivacyPage() {
  const router = useRouter();
  const [consents, setConsents] = useState<ConsentRecordDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDTO[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const c = await apiRequest<ConsentRecordDTO[]>(API_ROUTES.users.consents);
      setConsents(c);
      const logs = await apiRequest<PaginatedResponse<AuditLogDTO>>(
        API_ROUTES.auditLogs.root,
      ).catch(() => null);
      if (logs) setAuditLogs(logs.items);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load privacy settings.");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function latestConsent(scope: string): boolean {
    const match = consents.find((c) => c.scope === scope);
    return match ? match.granted : false;
  }

  async function toggleConsent(scope: string, granted: boolean) {
    await apiRequest(API_ROUTES.users.consents, {
      method: "POST",
      body: JSON.stringify({ scope, granted, version: "1.0" }),
    });
    await refresh();
  }

  return (
    <AppShell
      title="Privacy & Security"
      subtitle="Manage explicit consent records and review household security audit logs."
    >
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]"
        >
          {error}
        </p>
      )}

      <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Consent Records
        </h2>
        <ul className="space-y-2">
          {CONSENT_SCOPES.map((item) => {
            const granted = latestConsent(item.key);
            return (
              <li
                key={item.key}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <span className="text-[#F5F7FA]">{item.label}</span>
                <button
                  type="button"
                  onClick={() => void toggleConsent(item.key, !granted)}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    granted
                      ? "bg-status-success/15 text-status-success"
                      : "bg-white/5 text-[#A7B0C0]"
                  }`}
                >
                  {granted ? "Granted" : "Revoked / Off"}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Recent Audit Logs (Owner / Admin)
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No audit entries visible for your role.</p>
        ) : (
          <ul className="space-y-2">
            {auditLogs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-2.5 text-xs"
              >
                <span className="font-mono text-[#F5F7FA]">
                  {log.action} ({log.resource})
                </span>
                <span className="text-[#6E7787]">{new Date(log.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
