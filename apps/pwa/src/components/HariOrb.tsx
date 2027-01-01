"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { VoiceOrbState } from "@hari-home-ai/shared-types";

const STATE_CONFIG: Record<
  VoiceOrbState,
  {
    label: string;
    rimFrom: string;
    rimMid: string;
    rimTo: string;
    outerShadow: string;
    innerShadow: string;
    spinSeconds: number;
    waveActive: boolean;
    waveSpeed: number;
  }
> = {
  idle: {
    label: "Ready",
    rimFrom: "#9BF4FF",
    rimMid: "#35C9FF",
    rimTo: "#B77CFF",
    outerShadow:
      "0 0 32px rgba(53,201,255,0.45), 0 0 72px rgba(130,87,245,0.42), 0 0 110px rgba(54,134,245,0.22)",
    innerShadow:
      "inset 16px 14px 36px rgba(53,201,255,0.48), inset -16px -14px 40px rgba(168,85,247,0.55), inset 0 0 18px rgba(255,255,255,0.22)",
    spinSeconds: 14,
    waveActive: true,
    waveSpeed: 2.4,
  },
  listening: {
    label: "Listening",
    rimFrom: "#C4FFFF",
    rimMid: "#35C9FF",
    rimTo: "#20C997",
    outerShadow:
      "0 0 40px rgba(53,201,255,0.7), 0 0 88px rgba(32,201,151,0.5), 0 0 130px rgba(53,201,255,0.3)",
    innerShadow:
      "inset 18px 16px 40px rgba(53,201,255,0.65), inset -16px -14px 40px rgba(32,201,151,0.58), inset 0 0 22px rgba(255,255,255,0.3)",
    spinSeconds: 6,
    waveActive: true,
    waveSpeed: 0.75,
  },
  processing: {
    label: "Processing",
    rimFrom: "#D8B4FE",
    rimMid: "#8257F5",
    rimTo: "#35C9FF",
    outerShadow:
      "0 0 42px rgba(130,87,245,0.72), 0 0 92px rgba(53,201,255,0.45), 0 0 130px rgba(130,87,245,0.32)",
    innerShadow:
      "inset 18px 14px 42px rgba(168,85,247,0.65), inset -16px -16px 42px rgba(53,201,255,0.55), inset 0 0 22px rgba(255,255,255,0.28)",
    spinSeconds: 3.5,
    waveActive: true,
    waveSpeed: 0.95,
  },
  speaking: {
    label: "Speaking",
    rimFrom: "#B8F7FF",
    rimMid: "#3686F5",
    rimTo: "#C084FC",
    outerShadow:
      "0 0 44px rgba(53,201,255,0.68), 0 0 96px rgba(168,85,247,0.6), 0 0 140px rgba(54,134,245,0.32)",
    innerShadow:
      "inset 18px 16px 42px rgba(53,201,255,0.62), inset -18px -14px 44px rgba(192,132,252,0.65), inset 0 0 24px rgba(255,255,255,0.32)",
    spinSeconds: 5,
    waveActive: true,
    waveSpeed: 0.65,
  },
  interrupted: {
    label: "Interrupted",
    rimFrom: "#FDE68A",
    rimMid: "#F5B942",
    rimTo: "#A855F7",
    outerShadow: "0 0 36px rgba(245,185,66,0.45), 0 0 72px rgba(130,87,245,0.3)",
    innerShadow:
      "inset 14px 12px 32px rgba(245,185,66,0.45), inset -14px -12px 32px rgba(130,87,245,0.45)",
    spinSeconds: 0,
    waveActive: false,
    waveSpeed: 2,
  },
  offline: {
    label: "Offline",
    rimFrom: "#6E7B91",
    rimMid: "#3B4559",
    rimTo: "#232B3B",
    outerShadow: "0 0 24px rgba(110,123,145,0.2)",
    innerShadow: "inset 12px 12px 28px rgba(110,123,145,0.25), inset -12px -12px 28px rgba(11,15,25,0.8)",
    spinSeconds: 0,
    waveActive: false,
    waveSpeed: 2,
  },
  permission_denied: {
    label: "Mic Permission Denied",
    rimFrom: "#F5B942",
    rimMid: "#F05265",
    rimTo: "#8257F5",
    outerShadow: "0 0 36px rgba(240,82,101,0.42)",
    innerShadow:
      "inset 14px 14px 34px rgba(245,185,66,0.45), inset -14px -14px 34px rgba(240,82,101,0.45)",
    spinSeconds: 0,
    waveActive: false,
    waveSpeed: 2,
  },
  error: {
    label: "Error",
    rimFrom: "#FDA4AF",
    rimMid: "#F05265",
    rimTo: "#8257F5",
    outerShadow: "0 0 40px rgba(240,82,101,0.5)",
    innerShadow:
      "inset 14px 14px 36px rgba(240,82,101,0.55), inset -14px -14px 36px rgba(130,87,245,0.4)",
    spinSeconds: 0,
    waveActive: false,
    waveSpeed: 2,
  },
};

const WAVE_BARS = [12, 24, 38, 56, 38, 24, 12];

export function HariOrb({
  state,
  size = "lg",
  showLabel = true,
}: {
  state: VoiceOrbState;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const cfg = STATE_CONFIG[state];
  const animate = !prefersReducedMotion && state !== "offline";

  const dims =
    size === "sm"
      ? "h-12 w-12"
      : size === "md"
        ? "h-36 w-36"
        : "h-48 w-48 sm:h-52 sm:w-52";
  const scale = size === "sm" ? 0.3 : size === "md" ? 0.72 : 1;

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      {/* Flowing silk aurora energy waves behind the hero orb (matches reference screenshot) */}
      {size === "lg" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-visible"
        >
          <motion.svg
            viewBox="0 0 900 220"
            fill="none"
            className="mx-auto h-44 w-full max-w-4xl opacity-90 sm:h-52"
            animate={
              animate
                ? { y: [-4, 5, -4], opacity: [0.78, 0.96, 0.78] }
                : undefined
            }
            transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <defs>
              <linearGradient id="hariWaveLeft" x1="0%" y1="50%" x2="55%" y2="50%">
                <stop offset="0%" stopColor="#35C9FF" stopOpacity="0" />
                <stop offset="45%" stopColor="#35C9FF" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#3686F5" stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id="hariWaveRight" x1="45%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#8257F5" stopOpacity="0.85" />
                <stop offset="55%" stopColor="#C084FC" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#8257F5" stopOpacity="0" />
              </linearGradient>
              <filter id="hariSilkBlur" x="-15%" y="-35%" width="130%" height="170%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>

            {/* Broad glowing silk ribbon */}
            <path
              d="M -20 76 C 145 48, 225 182, 430 135 C 585 98, 705 186, 920 82 L 920 124 C 715 210, 585 130, 430 162 C 220 205, 138 92, -20 116 Z"
              fill="url(#hariWaveLeft)"
              opacity="0.35"
              filter="url(#hariSilkBlur)"
            />
            <path
              d="M 430 135 C 610 185, 725 84, 920 64 L 920 98 C 725 128, 620 206, 430 162 Z"
              fill="url(#hariWaveRight)"
              opacity="0.45"
              filter="url(#hariSilkBlur)"
            />

            {/* Crisp luminous silk edge filaments */}
            <path
              d="M -10 86 C 155 54, 220 176, 445 144 C 625 118, 735 178, 910 74"
              stroke="url(#hariWaveLeft)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 440 146 C 630 188, 740 88, 915 72"
              stroke="url(#hariWaveRight)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </motion.svg>
        </div>
      )}

      {/* Hollow Luminous Glass Sphere */}
      <motion.div
        className={`relative flex ${dims} items-center justify-center rounded-full`}
        style={{ boxShadow: cfg.outerShadow }}
        animate={
          animate && size !== "sm"
            ? {
                scale:
                  state === "listening" || state === "speaking"
                    ? [1, 1.045, 0.99, 1.03, 1]
                    : [1, 1.022, 1],
              }
            : undefined
        }
        transition={{
          duration: state === "listening" || state === "speaking" ? 1.8 : 4.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Rotating sharp neon rim gradient */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-full p-[2.5px]"
          style={{
            background: `conic-gradient(from 215deg, ${cfg.rimFrom}, ${cfg.rimMid}, ${cfg.rimTo}, #E9D5FF, ${cfg.rimFrom})`,
          }}
          animate={
            animate && cfg.spinSeconds > 0
              ? { rotate: 360 }
              : undefined
          }
          transition={{
            duration: cfg.spinSeconds || 14,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <div className="h-full w-full rounded-full bg-[#050918]" />
        </motion.div>

        {/* Deep hollow dark-glass core with inner chromatic rim light */}
        <div
          className="relative z-10 flex h-[calc(100%-5px)] w-[calc(100%-5px)] items-center justify-center rounded-full"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(8,14,34,0.96) 0%, rgba(10,18,44,0.9) 54%, rgba(53,201,255,0.22) 86%, rgba(168,85,247,0.34) 100%)",
            boxShadow: cfg.innerShadow,
          }}
        >
          {/* Specular top-left glass reflection arc */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full border border-white/15 opacity-50"
          />

          {/* 7 Glowing White / Ice-Blue Waveform Bars (pure GPU scaleY) */}
          <div
            className="relative z-20 flex items-center justify-center"
            style={{ gap: size === "sm" ? "2px" : "6px" }}
            aria-hidden="true"
          >
            {WAVE_BARS.map((h, i) => {
              const barHeight = Math.max(4, Math.round(h * scale));
              const isDynamic = animate && cfg.waveActive;
              const minScale =
                state === "listening" || state === "speaking" ? 0.42 : 0.78;
              const maxScale =
                state === "listening" || state === "speaking" ? 1.24 : 1.08;

              return (
                <motion.span
                  key={i}
                  style={{
                    height: `${barHeight}px`,
                    width: size === "sm" ? "2px" : "4px",
                  }}
                  className="rounded-full bg-gradient-to-b from-white via-[#DFF7FF] to-[#9BE8FF] shadow-[0_0_12px_rgba(155,232,255,0.9)]"
                  animate={
                    isDynamic
                      ? {
                          scaleY: [1, maxScale, minScale, 1],
                          opacity: [0.88, 1, 0.82, 0.88],
                        }
                      : undefined
                  }
                  transition={{
                    duration: cfg.waveSpeed,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.11,
                  }}
                />
              );
            })}
          </div>
        </div>

        <span className="sr-only">Hari voice assistant state: {cfg.label}</span>
      </motion.div>

      {showLabel && (
        <span className="text-xs font-medium uppercase tracking-widest text-ink-secondary">
          {cfg.label}
        </span>
      )}
    </div>
  );
}

export function VoiceVisualizer({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const bars = [0, 0.12, 0.24, 0.08, 0.18, 0.3, 0.06];
  return (
    <div className="flex h-8 items-center justify-center gap-1.5" aria-hidden="true">
      {bars.map((delay, idx) => (
        <motion.span
          key={idx}
          className="h-7 w-1 rounded-full bg-gradient-to-t from-accent via-accent-purple to-accent-cyan"
          animate={
            active && !prefersReducedMotion
              ? { scaleY: [0.3, 1, 0.4, 0.85, 0.3], opacity: [0.6, 1, 0.7, 1, 0.6] }
              : { scaleY: 0.25, opacity: 0.25 }
          }
          transition={{
            duration: 0.9,
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
            delay,
          }}
        />
      ))}
    </div>
  );
}
