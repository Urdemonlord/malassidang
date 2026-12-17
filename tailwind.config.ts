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
        paper: "#F8F8F6",
        surface: "#FFFFFF",
        ink: "#111111",
        secondary: "#666873",
        muted: "#92939A",
        line: "#E5E5E3",
        primary: "#1769FF",
        "primary-hover": "#0954DB",
        success: "#22A06B",
        warning: "#F2A900",
        danger: "#D93636",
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
