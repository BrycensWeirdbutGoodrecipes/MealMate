import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFFBF2",
        tomato: "#E85D4C",
        olive: "#7BA955",
        butter: "#F5C64E",
        sky: "#8ACADE",
        plum: "#B86BAF",
        ink: "#2A2420",
      },
      fontFamily: {
        display: ["'Young Serif'", "Georgia", "serif"],
        body: ["'Nunito'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
