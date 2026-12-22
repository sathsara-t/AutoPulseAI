/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "ui-sans-serif", "system-ui"],
        display: ["Source Serif 4", "Georgia", "serif"],
      },
      colors: {
        canvas: "#F8FAFC",
        carbon: "#0F172A",
        amber: {
          DEFAULT: "#F59E0B",
          400: "#FBBF24",
          700: "#B45309",
        },
        live: "#10B981",
        ink: "#0F172A",
        panel: "#FFFFFF",
        line: "#E2E8F0",
        copper: "#F59E0B",
        mist: "#64748B",
      },
      boxShadow: {
        glow: "0 12px 30px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
