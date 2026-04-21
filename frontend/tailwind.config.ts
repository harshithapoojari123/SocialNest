import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "hsl(var(--bg))",
        fg: "hsl(var(--fg))",
        panel: "hsl(var(--panel))",
        panelFg: "hsl(var(--panel-fg))",
        line: "hsl(var(--line))",
        accent: "hsl(var(--accent))",
        accentFg: "hsl(var(--accent-fg))",
        muted: "hsl(var(--muted))",
        mutedFg: "hsl(var(--muted-fg))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))"
      },
      boxShadow: {
        soft: "0 20px 60px rgba(7, 10, 20, 0.18)"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at 20% 20%, rgba(66, 153, 225, 0.18), transparent 28%), radial-gradient(circle at 80% 0%, rgba(245, 158, 11, 0.20), transparent 24%), linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0))"
      }
    }
  },
  plugins: []
};

export default config;
