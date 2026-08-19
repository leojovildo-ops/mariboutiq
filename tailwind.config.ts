import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        wine: {
          DEFAULT: "#7a3229",
          dark: "#632a22",
          border: "#6b2e26"
        },
        coral: {
          DEFAULT: "#d97a5d",
          hover: "#c76a4d",
          light: "#cba896"
        },
        cream: {
          50: "#fffaf6",
          100: "#fdfaf7",
          200: "#f8efe6",
          300: "#f0e0d5",
          400: "#e3cfc1",
          500: "#cdb6a7"
        },
        ink: {
          DEFAULT: "#2c1c16",
          muted: "#7a5c4f"
        },
        danger: {
          bg: "#f3ded6",
          text: "#a8402f",
          border: "#d99a86"
        },
        success: {
          bg: "oklch(94% 0.035 152)",
          text: "oklch(58% 0.13 152)"
        },
        warning: {
          bg: "oklch(94% 0.05 75)",
          text: "oklch(50% 0.1 68)"
        }
      },
      fontFamily: {
        serif: ["var(--font-newsreader)", "Newsreader", "serif"],
        sans: ["var(--font-bricolage)", "Bricolage Grotesque", "system-ui", "sans-serif"]
      },
      borderRadius: {
        card: "10px"
      }
    }
  },
  plugins: []
};

export default config;
