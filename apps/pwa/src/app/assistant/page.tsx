"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  API_ROUTES,
  type ConversationDTO,
  type MessageDTO,
  type VoiceSettingsDTO,
} from "@hari-home-ai/api-contracts";
import type {
  AiNodeHealthSnapshot,
  PaginatedResponse,
  SupportedLocale,
  VoiceOrbState,
} from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { VoiceOrb } from "@/components/VoiceOrb";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import { detectPwaCapabilities } from "@/lib/capabilities";

export default function AssistantPage() {
  const router = useRouter();
  const [orbState, setOrbState] = useState<VoiceOrbState>("offline");
  const [nodeStatus, setNodeStatus] = useState<"ONLINE" | "OFFLINE">("OFFLINE");
  const [locale, setLocale] = useState<SupportedLocale>("en-IN");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [prompt, setPrompt] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [micAvailable, setMicAvailable] = useState(false);

  useEffect(() => {
    setMicAvailable(detectPwaCapabilities().activeSessionMicrophone);
    Promise.all([
      apiRequest<AiNodeHealthSnapshot[]>(API_ROUTES.aiInference.nodes),
      apiRequest<VoiceSettingsDTO>(API_ROUTES.voiceSettings.root).catch(() => null),
    ])
      .then(([nodes, settings]) => {
        const online = nodes.some((n) => n.status === "ONLINE");
        setNodeStatus(online ? "ONLINE" : "OFFLINE");
        setOrbState(online ? "idle" : "offline");
        if (settings?.preferredLocale) setLocale(settings.preferredLocale);
      })
      .catch((err) => {
        if (err instanceof ApiRequestError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setOrbState("offline");
      });
  }, [router]);

  // Subscribe to live WebSocket updates for assistant replies & node status.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${wsProto}//${window.location.host}/ws`);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(String(event.data)) as {
          event?: string;
          payload?: Record<string, unknown>;
        };
        if (data.event === "ai.node.status.updated" && data.payload?.status) {
          const online = data.payload.status === "ONLINE";
          setNodeStatus(online ? "ONLINE" : "OFFLINE");
          setOrbState(online ? "idle" : "offline");
        }
        if (data.event === "message.created" && data.payload?.conversationId === conversationId) {
          setMessages((prev) => [
            ...prev,
            {
              id: String(data.payload?.id ?? crypto.randomUUID()),
              conversationId: String(data.payload?.conversationId ?? ""),
              role: "ASSISTANT",
              content: String(data.payload?.content ?? ""),
              locale,
              createdAt: String(data.payload?.createdAt ?? new Date().toISOString()),
            },
          ]);
          setOrbState("idle");
          setStatusMessage(null);
        }
      } catch {
        // Ignore malformed frames
      }
    };
    return () => ws.close();
  }, [conversationId, locale]);

  async function refreshMessages(convoId: string) {
    const res = await apiRequest<PaginatedResponse<MessageDTO>>(
      API_ROUTES.conversations.messages(convoId),
    );
    setMessages(res.items);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setStatusMessage(null);
    setOrbState("processing");

    try {
      let activeId = conversationId;
      if (!activeId) {
        const conversation = await apiRequest<ConversationDTO>(API_ROUTES.conversations.root, {
          method: "POST",
          body: JSON.stringify({ title: text.slice(0, 60), locale }),
        });
        activeId = conversation.id;
        setConversationId(activeId);
      }

      const userMsg = await apiRequest<MessageDTO>(API_ROUTES.conversations.messages(activeId), {
        method: "POST",
        body: JSON.stringify({ content: text, locale, policy: "REJECT_WHEN_OFFLINE" }),
      });
      setMessages((prev) => [...prev, userMsg]);
      setPrompt("");

      await apiRequest(API_ROUTES.aiInference.jobs, {
        method: "POST",
        body: JSON.stringify({
          jobType: "LLM_CHAT",
          policy: "REJECT_WHEN_OFFLINE",
          inputRef: { conversationId: activeId },
        }),
      });
      setStatusMessage("Waiting for response from your local AI inference node...");
      setTimeout(() => {
        if (activeId) void refreshMessages(activeId).catch(() => undefined);
      }, 4000);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setOrbState(nodeStatus === "ONLINE" ? "idle" : "offline");
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "AI inference node is offline. No response was fabricated.",
      );
    }
  }

  return (
    <AppShell
      title="Voice Assistant"
      subtitle={`Active locale: ${locale}. Always-on wake word and screen-off listening require the native Android client.`}
    >
      <section className="flex flex-col items-center gap-6 rounded-2xl border border-white/10 bg-surface p-8">
        <VoiceOrb state={orbState} />
        <p className="text-xs text-[#6E7787]">
          AI Node:{" "}
          <span className={nodeStatus === "ONLINE" ? "text-status-success" : "text-status-offline"}>
            {nodeStatus}
          </span>
          {" · "}
          Active-Session Microphone: {micAvailable ? "Supported" : "Unavailable"}
          {" · "}
          Always-On Wake Word: Not supported in PWA
        </p>

        {messages.length > 0 && (
          <div className="w-full max-w-2xl space-y-3 rounded-xl border border-white/5 bg-canvas/70 p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg px-4 py-2.5 text-sm ${
                  m.role === "USER"
                    ? "ml-8 bg-accent/20 text-[#F5F7FA]"
                    : "mr-8 bg-elevated text-[#F5F7FA]"
                }`}
              >
                <p className="mb-0.5 text-[11px] uppercase tracking-wider text-[#6E7787]">
                  {m.role === "USER" ? "You" : "Hari"}
                </p>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex w-full max-w-2xl gap-3">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Hari Home AI..."
            className="flex-1 rounded-lg border border-white/10 bg-elevated px-4 py-2.5 text-sm text-[#F5F7FA] focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Send
          </button>
        </form>

        {statusMessage && (
          <p role="status" className="max-w-2xl text-center text-sm text-[#A7B0C0]">
            {statusMessage}
          </p>
        )}
      </section>
    </AppShell>
  );
}
