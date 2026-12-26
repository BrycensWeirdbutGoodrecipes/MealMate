import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFF8EC",
        tomato: "#E85D4C",
        olive: "#5A7A3C",
        ink: "#1F1B16",
      },
      fontFamily: {
        display: ["'Young Serif'", "Georgia", "serif"],
        body: ["'Nunito'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
