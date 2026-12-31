"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mic, Send, Square, Volume2, VolumeX } from "lucide-react";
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
import { HariOrb, VoiceVisualizer } from "@/components/HariOrb";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import { detectPwaCapabilities } from "@/lib/capabilities";

export default function AssistantPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [orbState, setOrbState] = useState<VoiceOrbState>("offline");
  const [nodeStatus, setNodeStatus] = useState<"ONLINE" | "OFFLINE">("OFFLINE");
  const [locale, setLocale] = useState<SupportedLocale>("en-IN");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [prompt, setPrompt] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [micAvailable, setMicAvailable] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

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
          const replyText = String(data.payload?.content ?? "");
          setMessages((prev) => [
            ...prev,
            {
              id: String(data.payload?.id ?? crypto.randomUUID()),
              conversationId: String(data.payload?.conversationId ?? ""),
              role: "ASSISTANT",
              content: replyText,
              locale,
              createdAt: String(data.payload?.createdAt ?? new Date().toISOString()),
            },
          ]);
          if (
            speakReplies &&
            typeof window !== "undefined" &&
            "speechSynthesis" in window &&
            replyText
          ) {
            setOrbState("speaking");
            const utter = new SpeechSynthesisUtterance(replyText);
            utter.lang = locale;
            utter.onend = () => setOrbState("idle");
            window.speechSynthesis.speak(utter);
          } else {
            setOrbState("idle");
          }
          setStatusMessage(null);
        }
      } catch {
        // Ignore malformed frames
      }
    };
    return () => ws.close();
  }, [conversationId, locale, speakReplies]);

  function startPushToTalk() {
    if (typeof window === "undefined") return;
    const SR =
      (window as unknown as Record<string, unknown>).SpeechRecognition ??
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (typeof SR !== "function") {
      setStatusMessage("Browser speech recognition is unavailable here; type your message below.");
      return;
    }
    const recognition = new (
      SR as new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      }
    )();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    setOrbState("listening");
    setStatusMessage("Listening in active browser session...");
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) setPrompt(transcript);
    };
    recognition.onerror = (e) => {
      if (e?.error === "not-allowed") {
        setOrbState("permission_denied");
        setStatusMessage("Microphone permission denied by the browser.");
      } else {
        setOrbState("error");
        setStatusMessage("Could not capture speech. Try again or type your message.");
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setOrbState((prev) =>
        prev === "listening" ? (nodeStatus === "ONLINE" ? "idle" : "offline") : prev,
      );
    };
    recognition.start();
  }

  function handleStopOrInterrupt() {
    recognitionRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setOrbState("interrupted");
    setStatusMessage("Session interrupted.");
    notify("Voice session interrupted", "info");
  }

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
      setStatusMessage("Queued on your local AI inference node...");
      setTimeout(() => {
        if (activeId) void refreshMessages(activeId).catch(() => undefined);
      }, 4000);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setOrbState(nodeStatus === "ONLINE" ? "error" : "offline");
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
      subtitle="Active-session push-to-talk and multilingual chat. Always-on wake word is reserved for native Android."
    >
      <section className="hari-card flex flex-col items-center gap-6 rounded-3xl p-6 sm:p-10">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <StatusBadge
            tone={nodeStatus === "ONLINE" ? "success" : "offline"}
            label={nodeStatus === "ONLINE" ? "AI Node Online" : "AI Node Offline"}
          />
          <div className="flex items-center gap-2">
            <label htmlFor="assistant-locale" className="sr-only">
              Assistant language
            </label>
            <select
              id="assistant-locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="rounded-xl border border-white/10 bg-elevated px-3 py-1.5 text-xs font-medium text-ink-primary"
            >
              <option value="en-IN">English (IN)</option>
              <option value="gu-IN">ગુજરાતી (Gujarati)</option>
              <option value="hi-IN">हिन्दी (Hindi)</option>
            </select>
            <button
              type="button"
              onClick={() => setSpeakReplies((v) => !v)}
              aria-pressed={speakReplies}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-elevated px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
            >
              {speakReplies ? (
                <Volume2 className="h-3.5 w-3.5 text-accent-cyan" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{speakReplies ? "Speech On" : "Speech Off"}</span>
            </button>
          </div>
        </div>

        <HariOrb state={orbState} size="lg" />
        <VoiceVisualizer active={orbState === "listening" || orbState === "speaking"} />

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={startPushToTalk}
            disabled={!micAvailable}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent to-accent-purple px-5 py-2.5 text-sm font-medium text-white shadow-glow-blue transition hover:opacity-95 disabled:opacity-40"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Push to Talk</span>
          </button>
          {(orbState === "listening" || orbState === "speaking" || orbState === "processing") && (
            <button
              type="button"
              onClick={handleStopOrInterrupt}
              className="inline-flex items-center gap-2 rounded-xl border border-status-warning/40 bg-status-warning/15 px-4 py-2.5 text-sm font-medium text-status-warning"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stop / Interrupt</span>
            </button>
          )}
        </div>

        {messages.length > 0 && (
          <div
            aria-label="Conversation transcript"
            className="w-full max-w-2xl space-y-3 rounded-2xl border border-white/10 bg-canvas/75 p-4"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-4 py-3 text-sm ${
                  m.role === "USER"
                    ? "ml-6 border border-accent/25 bg-accent/15 text-ink-primary"
                    : "mr-6 border border-white/5 bg-elevated text-ink-primary"
                }`}
              >
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {m.role === "USER" ? "You" : "Hari"}
                </p>
                <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex w-full max-w-2xl gap-2.5">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Type a message or use Push to Talk..."
            className="flex-1 rounded-xl border border-white/10 bg-elevated px-4 py-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-cyan focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>

        {statusMessage && (
          <p role="status" className="max-w-2xl text-center text-xs text-ink-secondary">
            {statusMessage}
          </p>
        )}
      </section>
    </AppShell>
  );
}
