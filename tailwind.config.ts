import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        surface2: "rgb(var(--surface-2) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        brand: "rgb(var(--brand) / <alpha-value>)",
        "brand-ink": "rgb(var(--brand-ink) / <alpha-value>)",
        good: "rgb(var(--good) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        bad: "rgb(var(--bad) / <alpha-value>)",
      },
      fontSize: {
        // rem-based so dynamic font scaling (browser / OS text size) works everywhere.
        base: ["1.125rem", "1.6"],
        lg: ["1.25rem", "1.5"],
        xl: ["1.5rem", "1.35"],
        "2xl": ["1.875rem", "1.25"],
      },
      minHeight: { tap: "3rem" },
      minWidth: { tap: "3rem" },
    },
  },
  plugins: [],
};

export default config;
