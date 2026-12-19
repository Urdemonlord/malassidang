import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F7F2E4",
        surface: "#FFFFFF",
        ink: "#111111",
        secondary: "#666873",
        muted: "#92939A",
        line: "#E3DCC8",
        primary: "#1E5B4A",
        "primary-hover": "#17473A",
        success: "#22A06B",
        warning: "#F2A900",
        danger: "#C0392B",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        subtle: "0 2px 8px rgba(0, 0, 0, 0.035)",
      },
    },
  },
  plugins: [],
};
export default config;
