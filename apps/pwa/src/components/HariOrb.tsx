"use client";

import type { VoiceOrbState } from "@hari-home-ai/shared-types";

const STATE_META: Record<
  VoiceOrbState,
  { label: string; ringGlow: string; innerGlow: string; animated: boolean }
> = {
  idle: {
    label: "Ready",
    ringGlow:
      "shadow-[0_0_55px_rgba(53,201,255,0.45),0_0_95px_rgba(130,87,245,0.45),inset_0_0_32px_rgba(53,201,255,0.35)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(53,201,255,0.55)_0%,rgba(54,134,245,0.28)_38%,rgba(130,87,245,0.45)_75%,rgba(11,15,25,0.92)_100%)]",
    animated: true,
  },
  listening: {
    label: "Listening",
    ringGlow:
      "shadow-[0_0_65px_rgba(53,201,255,0.65),0_0_110px_rgba(32,201,151,0.45),inset_0_0_36px_rgba(53,201,255,0.5)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(53,201,255,0.7)_0%,rgba(32,201,151,0.38)_45%,rgba(54,134,245,0.45)_80%,rgba(11,15,25,0.9)_100%)]",
    animated: true,
  },
  processing: {
    label: "Processing",
    ringGlow:
      "shadow-[0_0_65px_rgba(130,87,245,0.65),0_0_110px_rgba(54,134,245,0.5),inset_0_0_36px_rgba(130,87,245,0.5)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(160,130,248,0.7)_0%,rgba(130,87,245,0.42)_45%,rgba(54,134,245,0.45)_80%,rgba(11,15,25,0.9)_100%)]",
    animated: true,
  },
  speaking: {
    label: "Speaking",
    ringGlow:
      "shadow-[0_0_70px_rgba(53,201,255,0.6),0_0_115px_rgba(130,87,245,0.6),inset_0_0_38px_rgba(53,201,255,0.5)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(53,201,255,0.7)_0%,rgba(54,134,245,0.45)_45%,rgba(130,87,245,0.55)_80%,rgba(11,15,25,0.9)_100%)]",
    animated: true,
  },
  interrupted: {
    label: "Interrupted",
    ringGlow: "shadow-[0_0_55px_rgba(245,185,66,0.45)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(245,185,66,0.45)_0%,rgba(130,87,245,0.35)_60%,rgba(11,15,25,0.92)_100%)]",
    animated: false,
  },
  offline: {
    label: "Offline",
    ringGlow: "shadow-[0_0_32px_rgba(110,123,145,0.2)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(110,123,145,0.35)_0%,rgba(26,34,51,0.7)_65%,rgba(11,15,25,0.95)_100%)]",
    animated: false,
  },
  permission_denied: {
    label: "Mic Permission Denied",
    ringGlow: "shadow-[0_0_50px_rgba(240,82,101,0.4)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(245,185,66,0.4)_0%,rgba(240,82,101,0.35)_60%,rgba(11,15,25,0.92)_100%)]",
    animated: false,
  },
  error: {
    label: "Error",
    ringGlow: "shadow-[0_0_55px_rgba(240,82,101,0.45)]",
    innerGlow:
      "bg-[radial-gradient(circle_at_30%_25%,rgba(240,82,101,0.5)_0%,rgba(130,87,245,0.35)_65%,rgba(11,15,25,0.92)_100%)]",
    animated: false,
  },
};

const WAVE_HEIGHTS = [14, 26, 40, 56, 38, 24, 14];

export function HariOrb({
  state,
  size = "lg",
  showLabel = true,
}: {
  state: VoiceOrbState;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}) {
  const meta = STATE_META[state];
  const dims =
    size === "sm"
      ? "h-12 w-12"
      : size === "md"
        ? "h-32 w-32"
        : "h-44 w-44 sm:h-48 sm:w-48";
  const scale = size === "sm" ? 0.32 : size === "md" ? 0.72 : 1;

  return (
    <div className="relative flex flex-col items-center gap-3" role="status" aria-live="polite">
      {/* Ambient blue-to-purple light ribbon behind the hero orb */}
      {size === "lg" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-28 top-1/2 h-24 -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-accent-cyan/20 to-accent-purple/25 blur-2xl"
        />
      )}

      <div
        className={`relative flex ${dims} items-center justify-center rounded-full p-[2px] ${meta.ringGlow} transition-all duration-500 ${
          meta.animated && size !== "sm" ? "animate-orb-breathe" : ""
        }`}
        style={{
          background:
            state === "offline"
              ? "linear-gradient(135deg, rgba(110,123,145,0.5), rgba(33,43,64,0.8))"
              : "linear-gradient(135deg, #35C9FF 0%, #3686F5 45%, #8257F5 100%)",
        }}
      >
        <div
          className={`flex h-full w-full items-center justify-center rounded-full ${meta.innerGlow} backdrop-blur-md`}
        >
          {/* Crisp vertical audio waveform bars inside the orb */}
          <div className="flex items-center justify-center gap-[5px]" aria-hidden="true">
            {WAVE_HEIGHTS.map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${Math.max(4, Math.round(h * scale))}px`,
                  width: size === "sm" ? "2px" : "4px",
                  animationDelay: `${i * 95}ms`,
                }}
                className={`rounded-full bg-white/95 shadow-[0_0_10px_rgba(255,255,255,0.65)] ${
                  state === "listening" || state === "speaking" || state === "processing"
                    ? "animate-bar-wave"
                    : ""
                }`}
              />
            ))}
          </div>
        </div>
        <span className="sr-only">Hari voice assistant state: {meta.label}</span>
      </div>

      {showLabel && (
        <span className="text-xs font-medium uppercase tracking-widest text-ink-secondary">
          {meta.label}
        </span>
      )}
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
