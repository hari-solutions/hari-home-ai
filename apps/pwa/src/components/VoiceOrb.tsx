"use client";

import type { VoiceOrbState } from "@hari-home-ai/shared-types";

const STATE_STYLES: Record<VoiceOrbState, { label: string; ring: string; glow: string }> = {
  idle: {
    label: "Ready",
    ring: "from-[#3686F5] via-[#7C5CFF] to-[#1A1F29]",
    glow: "shadow-[0_0_80px_rgba(54,134,245,0.28)]",
  },
  listening: {
    label: "Listening",
    ring: "from-[#4C95F7] via-[#30D158] to-[#1A1F29]",
    glow: "shadow-[0_0_96px_rgba(48,209,88,0.34)]",
  },
  processing: {
    label: "Processing",
    ring: "from-[#9B87F5] via-[#3686F5] to-[#1A1F29]",
    glow: "shadow-[0_0_96px_rgba(124,92,255,0.38)]",
  },
  speaking: {
    label: "Speaking",
    ring: "from-[#3686F5] via-[#9B87F5] to-[#1A1F29]",
    glow: "shadow-[0_0_96px_rgba(54,134,245,0.42)]",
  },
  offline: {
    label: "AI Node Offline",
    ring: "from-[#4B5261] via-[#2D3340] to-[#1A1F29]",
    glow: "shadow-[0_0_40px_rgba(110,119,135,0.18)]",
  },
};

export function VoiceOrb({ state }: { state: VoiceOrbState }) {
  const style = STATE_STYLES[state];
  const animate = state === "listening" || state === "processing" || state === "speaking";

  return (
    <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
      <div
        className={`relative flex h-44 w-44 items-center justify-center rounded-full border border-white/10 bg-surface ${style.glow} transition-all duration-500`}
      >
        <div
          className={`h-32 w-32 rounded-full bg-gradient-to-br ${style.ring} ${animate ? "animate-pulse" : ""}`}
        />
        <span className="sr-only">Voice assistant status: {style.label}</span>
      </div>
      <span className="text-sm font-medium tracking-wide text-[#A7B0C0]">{style.label}</span>
    </div>
  );
}

