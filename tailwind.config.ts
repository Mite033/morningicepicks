import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        raised: token("raised"),
        line: token("line"),
        ink: token("ink"),
        muted: token("muted"),
        goal: token("goal"),
        "goal-ink": token("goal-ink"),
        ice: token("ice"),
        loss: token("loss"),
        caution: token("caution"),
      },
      fontFamily: {
        sans: ['"Archivo Variable"', "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      // rem-based so the in-app text size setting and the OS text size both scale everything.
      fontSize: {
        xs: ["0.8125rem", { lineHeight: "1.35" }],
        sm: ["0.9375rem", { lineHeight: "1.45" }],
        base: ["1.0625rem", { lineHeight: "1.55" }],
        lg: ["1.1875rem", { lineHeight: "1.4" }],
        xl: ["1.4375rem", { lineHeight: "1.2" }],
        "2xl": ["1.875rem", { lineHeight: "1.1" }],
        "3xl": ["2.5rem", { lineHeight: "1" }],
        "4xl": ["3.25rem", { lineHeight: "0.95" }],
      },
      borderRadius: {
        sm: "0.5rem",
        DEFAULT: "0.75rem",
        lg: "1rem",
        xl: "1.25rem",
      },
      minHeight: { tap: "3rem" },
      minWidth: { tap: "3rem" },
      maxWidth: { page: "72rem" },
      boxShadow: {
        lift: "0 1px 0 rgb(var(--shadow) / 0.04), 0 8px 24px -12px rgb(var(--shadow) / 0.35)",
        sheet: "0 -12px 40px -8px rgb(var(--shadow) / 0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
