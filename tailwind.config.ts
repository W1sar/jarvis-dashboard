import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { accent: "rgb(var(--accent) / <alpha-value>)", canvas: "#EBDFD7", ink: "#1c1917", side: "#060606" },
      keyframes: { pulseDot: { "0%,100%": { opacity: "1", transform: "scale(1)" }, "50%": { opacity: ".4", transform: "scale(1.6)" } } },
      animation: { pulseDot: "pulseDot 2s ease-in-out infinite" },
    },
  },
  plugins: [],
} satisfies Config;
