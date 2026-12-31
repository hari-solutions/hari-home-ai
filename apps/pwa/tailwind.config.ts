import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0B0F19",
        surface: "#141B2A",
        elevated: "#1A2233",
        "surface-hover": "#212B40",
        "ink-primary": "#F5F7FC",
        "ink-secondary": "#A0AABD",
        "ink-muted": "#6E7B91",
        accent: {
          DEFAULT: "#3686F5",
          hover: "#4E96F7",
          purple: "#8257F5",
          "purple-soft": "#A082F8",
          cyan: "#35C9FF",
        },
        status: {
          success: "#20C997",
          warning: "#F5B942",
          danger: "#F05265",
          offline: "#6E7B91",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "Segoe UI",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 10px 30px -12px rgba(0, 0, 0, 0.55)",
        "glow-blue": "0 0 40px rgba(54, 134, 245, 0.25)",
        "glow-purple": "0 0 48px rgba(130, 87, 245, 0.28)",
        "glow-cyan": "0 0 40px rgba(53, 201, 255, 0.25)",
      },
      keyframes: {
        "orb-breathe": {
          "0%, 100%": { transform: "scale(1)", opacity: "0.92" },
          "50%": { transform: "scale(1.045)", opacity: "1" },
        },
        "bar-wave": {
          "0%, 100%": { transform: "scaleY(0.3)" },
          "50%": { transform: "scaleY(1)" },
        },
      },
      animation: {
        "orb-breathe": "orb-breathe 3.6s ease-in-out infinite",
        "bar-wave": "bar-wave 0.9s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
