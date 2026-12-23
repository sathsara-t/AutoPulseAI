/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "ui-sans-serif", "system-ui"],
        display: ["Source Serif 4", "Georgia", "serif"],
      },
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        carbon: "#0F172A",
        amber: {
          DEFAULT: "#F59E0B",
          400: "#FBBF24",
          700: "#B45309",
        },
        live: "#10B981",
        ink: "#0F172A",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        fg: "rgb(var(--color-fg) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)",
        copper: "#F59E0B",
        mist: "rgb(var(--color-mist) / <alpha-value>)",
        track: "rgb(var(--color-track) / <alpha-value>)",
      },
      boxShadow: {
        glow: "0 12px 30px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
