"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  API_ROUTES,
  type AuthUserDTO,
  type DeviceDTO,
  type EnrollAiNodeResponseDTO,
  type HouseholdSummaryDTO,
} from "@hari-home-ai/api-contracts";
import type { AiNodeHealthSnapshot } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [households, setHouseholds] = useState<HouseholdSummaryDTO[]>([]);
  const [devices, setDevices] = useState<DeviceDTO[]>([]);
  const [aiNodes, setAiNodes] = useState<AiNodeHealthSnapshot[]>([]);
  const [nodeName, setNodeName] = useState("");
  const [enrolled, setEnrolled] = useState<EnrollAiNodeResponseDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [me, hh, dev, nodes] = await Promise.all([
          apiRequest<AuthUserDTO>(API_ROUTES.auth.me),
          apiRequest<HouseholdSummaryDTO[]>(API_ROUTES.households.root),
          apiRequest<DeviceDTO[]>(API_ROUTES.devices.root),
          apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes),
        ]);
        if (!active) return;
        setUser(me);
        setHouseholds(hh);
        setDevices(dev);
        setAiNodes(nodes);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiRequestError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load household data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <AppShell
      title={loading ? "Household Dashboard" : `Welcome, ${user?.displayName ?? "Member"}`}
      subtitle={user?.email ?? "Loading household workspace..."}
    >
      {error && (
        <div role="alert" className="rounded-xl border border-status-danger/40 bg-status-danger/10 p-4 text-sm text-[#FFD2CE]">
          {error}
        </div>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          AI Inference Nodes
        </h2>
        <form
          onSubmit={async (e: FormEvent<HTMLFormElement>) => {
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
              const nodes = await apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes);
              setAiNodes(nodes);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to enroll AI node.");
            }
          }}
          className="flex flex-wrap gap-3"
        >
          <input
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            placeholder="New Windows AI node name (e.g. Living Room PC)"
            className="flex-1 rounded-lg border border-white/10 bg-elevated px-3.5 py-2 text-sm text-[#F5F7FA]"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Enroll AI Node
          </button>
        </form>
        {enrolled && (
          <div className="space-y-1 rounded-xl border border-accent/40 bg-accent/10 p-4 text-xs">
            <p className="font-medium text-[#F5F7FA]">
              Node enrolled — copy this one-time token into apps/ai-node/.env now:
            </p>
            <p className="font-mono text-[#A7B0C0]">AI_NODE_ID={enrolled.nodeId}</p>
            <p className="break-all font-mono text-[#A7B0C0]">AI_NODE_TOKEN={enrolled.nodeToken}</p>
          </div>
        )}
        {aiNodes.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">
            No local AI inference node registered yet. Inference requests fail explicitly until a node connects.
          </p>
        ) : (
          <ul className="space-y-2">
            {aiNodes.map((node) => (
              <li
                key={node.nodeId}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <span className="font-medium text-[#F5F7FA]">{node.name}</span>
                <span className={node.status === "ONLINE" ? "text-status-success" : "text-status-offline"}>
                  {node.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">Households</h2>
        <ul className="space-y-2">
          {households.map((h) => (
            <li
              key={h.id}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
            >
              <span className="font-medium text-[#F5F7FA]">{h.name}</span>
              <span className="text-[#A7B0C0]">{h.role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-surface p-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Active Devices
        </h2>
        <ul className="space-y-2">
          {devices.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-[#F5F7FA]">{d.name}</p>
                <p className="text-xs text-[#6E7787]">{d.platform}</p>
              </div>
              <span className="text-xs text-[#A7B0C0]">{d.revokedAt ? "Revoked" : "Active"}</span>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
