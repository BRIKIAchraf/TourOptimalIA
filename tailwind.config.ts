import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: { extend: { colors: { brand: "#0f766e" } } },
  plugins: [],
} satisfies Config;
