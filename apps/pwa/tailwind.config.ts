import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#111318",
        surface: "#1A1F29",
        elevated: "#212734",
        accent: {
          DEFAULT: "#3686F5",
          hover: "#4C95F7",
          purple: "#7C5CFF",
          "purple-soft": "#9B87F5",
        },
        status: {
          success: "#30D158",
          warning: "#FFD60A",
          danger: "#FF453A",
          offline: "#6E7787",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "SF Pro Display", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

