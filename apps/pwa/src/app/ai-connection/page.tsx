"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Cpu, RefreshCw, Server } from "lucide-react";
import {
  API_ROUTES,
  type EnrollAiNodeResponseDTO,
  type HealthResponseDTO,
} from "@hari-home-ai/api-contracts";
import type { AiNodeHealthSnapshot } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function AiConnectionPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [nodes, setNodes] = useState<AiNodeHealthSnapshot[]>([]);
  const [vpsHealth, setVpsHealth] = useState<HealthResponseDTO | null>(null);
  const [nodeName, setNodeName] = useState("");
  const [enrolled, setEnrolled] = useState<EnrollAiNodeResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [nodeList, health] = await Promise.all([
        apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes),
        fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}${API_ROUTES.health.ready}`, {
          credentials: "include",
        })
          .then((r) => r.json() as Promise<HealthResponseDTO>)
          .catch(() => null),
      ]);
      setNodes(nodeList);
      setVpsHealth(health);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load AI connection diagnostics.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleEnroll(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nodeName.trim()) return;
    setError(null);
    try {
      const res = await apiRequest<EnrollAiNodeResponseDTO>(API_ROUTES.aiInference.nodes, {
        method: "POST",
        body: JSON.stringify({ name: nodeName.trim() }),
      });
      setEnrolled(res);
      setNodeName("");
      notify("AI inference node enrolled", "success");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enroll AI node.");
    }
  }

  return (
    <AppShell
      title="AI Connection & Diagnostics"
      subtitle="Live VPS readiness, registered Windows RTX inference nodes, and outbound-only enrollment."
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
        <h2 className="text-sm font-semibold text-ink-primary">Enroll Local Windows AI Node</h2>
        <form onSubmit={handleEnroll} className="flex flex-wrap gap-3">
          <input
            required
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            placeholder="Node name (e.g. Home RTX 2060 Super)"
            className="flex-1 rounded-xl border border-white/10 bg-elevated px-4 py-2.5 text-sm text-ink-primary"
          />
          <button
            type="submit"
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Generate Node Token
          </button>
        </form>
        {enrolled && (
          <div className="space-y-1.5 rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 p-4 text-xs">
            <p className="font-semibold text-ink-primary">
              One-time enrollment credentials (copy into apps/ai-node/.env now):
            </p>
            <p className="font-mono text-ink-secondary">
              CONTROL_PLANE_API_URL=https://www.a1bandb.com
            </p>
            <p className="font-mono text-ink-secondary">AI_NODE_ID={enrolled.nodeId}</p>
            <p className="break-all font-mono text-ink-secondary">
              AI_NODE_TOKEN={enrolled.nodeToken}
            </p>
          </div>
        )}
      </section>

      <section className="hari-card space-y-4 rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-ink-primary">Registered Inference Nodes</h2>
        {loading ? (
          <SkeletonLoader rows={2} />
        ) : nodes.length === 0 ? (
          <EmptyState
            title="No AI inference nodes enrolled"
            description="Enroll your Windows 11 RTX node above. It connects outbound-only over HTTPS with zero public ports."
            icon={<Cpu className="h-5 w-5" />}
          />
        ) : (
          <ul className="space-y-3">
            {nodes.map((node) => (
              <li
                key={node.nodeId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/5 bg-elevated p-4 text-sm"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-ink-primary">{node.name}</p>
                  <p className="text-xs text-ink-secondary">
                    Last heartbeat:{" "}
                    {node.lastHeartbeatAt
                      ? new Date(node.lastHeartbeatAt).toLocaleString()
                      : "Never"}
                  </p>
                  {node.metrics?.gpuMemoryTotalMb && (
                    <p className="text-xs text-ink-muted">
                      GPU VRAM: {node.metrics.gpuMemoryUsedMb ?? 0} /{" "}
                      {node.metrics.gpuMemoryTotalMb} MB
                    </p>
                  )}
                </div>
                <StatusBadge
                  tone={node.status === "ONLINE" ? "success" : "offline"}
                  label={node.status}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
