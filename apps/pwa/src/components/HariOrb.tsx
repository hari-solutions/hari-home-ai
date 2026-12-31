"use client";

import type { VoiceOrbState } from "@hari-home-ai/shared-types";

const STATE_META: Record<
  VoiceOrbState,
  { label: string; gradient: string; glow: string; ring: string; animated: boolean }
> = {
  idle: {
    label: "Ready",
    gradient: "from-[#3686F5] via-[#8257F5] to-[#141B2A]",
    glow: "shadow-[0_0_84px_rgba(54,134,245,0.34)]",
    ring: "border-accent-cyan/35",
    animated: false,
  },
  listening: {
    label: "Listening",
    gradient: "from-[#35C9FF] via-[#20C997] to-[#141B2A]",
    glow: "shadow-[0_0_104px_rgba(53,201,255,0.45)]",
    ring: "border-accent-cyan/60",
    animated: true,
  },
  processing: {
    label: "Processing",
    gradient: "from-[#8257F5] via-[#3686F5] to-[#141B2A]",
    glow: "shadow-[0_0_104px_rgba(130,87,245,0.48)]",
    ring: "border-accent-purple/60",
    animated: true,
  },
  speaking: {
    label: "Speaking",
    gradient: "from-[#3686F5] via-[#35C9FF] to-[#8257F5]",
    glow: "shadow-[0_0_104px_rgba(54,134,245,0.5)]",
    ring: "border-accent/60",
    animated: true,
  },
  interrupted: {
    label: "Interrupted",
    gradient: "from-[#F5B942] via-[#8257F5] to-[#141B2A]",
    glow: "shadow-[0_0_72px_rgba(245,185,66,0.32)]",
    ring: "border-status-warning/50",
    animated: false,
  },
  offline: {
    label: "AI Node Offline",
    gradient: "from-[#4B5568] via-[#252D3D] to-[#141B2A]",
    glow: "shadow-[0_0_32px_rgba(110,123,145,0.16)]",
    ring: "border-white/10",
    animated: false,
  },
  permission_denied: {
    label: "Microphone Permission Denied",
    gradient: "from-[#F5B942] via-[#F05265] to-[#141B2A]",
    glow: "shadow-[0_0_64px_rgba(240,82,101,0.32)]",
    ring: "border-status-warning/50",
    animated: false,
  },
  error: {
    label: "Error",
    gradient: "from-[#F05265] via-[#8257F5] to-[#141B2A]",
    glow: "shadow-[0_0_64px_rgba(240,82,101,0.4)]",
    ring: "border-status-danger/50",
    animated: false,
  },
};

export function HariOrb({
  state,
  size = "lg",
}: {
  state: VoiceOrbState;
  size?: "md" | "lg";
}) {
  const meta = STATE_META[state];
  const outer = size === "md" ? "h-32 w-32" : "h-44 w-44";
  const inner = size === "md" ? "h-24 w-24" : "h-32 w-32";

  return (
    <div className="flex flex-col items-center gap-3.5" role="status" aria-live="polite">
      <div
        className={`relative flex ${outer} items-center justify-center rounded-full border ${meta.ring} bg-surface/80 ${meta.glow} transition-all duration-500`}
      >
        <div
          className={`${inner} rounded-full bg-gradient-to-br ${meta.gradient} ${
            meta.animated ? "animate-orb-breathe" : ""
          }`}
        />
        <span className="sr-only">Hari voice assistant state: {meta.label}</span>
      </div>
      <span className="text-xs font-medium uppercase tracking-widest text-ink-secondary">
        {meta.label}
      </span>
    </div>
  );
}

export function VoiceVisualizer({ active }: { active: boolean }) {
  const bars = [0, 120, 240, 80, 180, 300, 60];
  return (
    <div className="flex h-8 items-center justify-center gap-1.5" aria-hidden="true">
      {bars.map((delay, idx) => (
        <span
          key={idx}
          style={{ animationDelay: `${delay}ms` }}
          className={`w-1 rounded-full transition-all ${
            active
              ? "h-7 animate-bar-wave bg-gradient-to-t from-accent via-accent-purple to-accent-cyan"
              : "h-2 bg-white/15"
          }`}
        />
      ))}
    </div>
  );
}

