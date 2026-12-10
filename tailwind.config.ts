import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        marque: { 50: "#effaf4", 100: "#d8f3e3", 500: "#1f9d5c", 600: "#17804a", 700: "#14663d" },
      },
    },
  },
  plugins: [],
} satisfies Config;
