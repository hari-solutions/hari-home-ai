"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Cloud, RefreshCw, Server, Sparkles } from "lucide-react";
import { API_ROUTES, type HealthResponseDTO } from "@hari-home-ai/api-contracts";
import type { AiNodeHealthSnapshot } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function AiConnectionPage() {
  const router = useRouter();
  const [providers, setProviders] = useState<AiNodeHealthSnapshot[]>([]);
  const [vpsHealth, setVpsHealth] = useState<HealthResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [list, health] = await Promise.all([
        apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes),
        fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}${API_ROUTES.health.ready}`, {
          credentials: "include",
        })
          .then((r) => r.json() as Promise<HealthResponseDTO>)
          .catch(() => null),
      ]);
      setProviders(list);
      setVpsHealth(health);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load Cloud AI diagnostics.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppShell
      title="Cloud AI & Diagnostics"
      subtitle="24/7 Cloud AI providers (OpenAI & Google Gemini) with automatic failover on your VPS."
    >
      {error && <ErrorState message={error} onRetry={() => void refresh()} />}

      <section className="hari-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <Server className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink-primary">Central VPS Control Plane</h2>
            <p className="text-xs text-ink-secondary">
              Database: {vpsHealth?.checks?.database ?? "unknown"} · Redis:{" "}
              {vpsHealth?.checks?.redis ?? "unknown"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge
            tone={vpsHealth?.status === "ok" ? "success" : "warning"}
            label={vpsHealth?.status === "ok" ? "VPS Healthy" : "Checking"}
          />
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-elevated px-3 py-2 text-xs font-medium text-ink-primary hover:bg-surface-hover"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      <section className="hari-card space-y-4 rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink-primary">Active Cloud AI Providers</h2>
          <span className="text-xs text-ink-muted">100% Cloud · 24/7 Failover</span>
        </div>

        {loading ? (
          <SkeletonLoader rows={2} />
        ) : providers.length === 0 ? (
          <EmptyState
            title="No Cloud AI provider configured"
            description="Add OPENAI_API_KEY or GEMINI_API_KEY to /opt/hari-home-ai/.env on your VPS to enable 24/7 inference."
            icon={<Cloud className="h-5 w-5" />}
          />
        ) : (
          <ul className="space-y-3">
            {providers.map((provider, idx) => (
              <li
                key={provider.nodeId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/5 bg-elevated p-4 text-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-purple/15 text-accent-cyan">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink-primary">{provider.name}</p>
                      <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {idx === 0 ? "Primary" : "Failover"}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Model: <span className="font-mono text-accent-cyan">{provider.models?.llm ?? "configured"}</span>
                    </p>
                  </div>
                </div>
                <StatusBadge
                  tone={provider.status === "ONLINE" ? "success" : "offline"}
                  label={provider.status}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
