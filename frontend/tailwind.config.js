/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "system-ui", "sans-serif"],
        display: ['"Space Grotesk"', '"Inter"', "system-ui", "sans-serif"],
      },
      colors: {
        nebula: {
          50:  "#f5f0ff",
          100: "#ebe0ff",
          200: "#d5bfff",
          300: "#b794ff",
          400: "#9668ff",
          500: "#7b3fff",
          600: "#6820ff",
          700: "#5610e6",
          800: "#460cb8",
          900: "#2e0880",
          950: "#1a0447",
        },
        aurora: {
          pink:   "#ec4899",
          violet: "#a855f7",
          indigo: "#6366f1",
          cyan:   "#06b6d4",
          mint:   "#10d9b4",
          coral:  "#fb7185",
          amber:  "#fbbf24",
        },
      },
      backgroundImage: {
        "nebula-gradient":
          "radial-gradient(ellipse at top left, rgba(168,85,247,0.35), transparent 55%), radial-gradient(ellipse at bottom right, rgba(6,182,212,0.25), transparent 55%), linear-gradient(135deg, #0a0613 0%, #120d1f 100%)",
        "aurora-text":
          "linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #06b6d4 100%)",
        "aurora-btn":
          "linear-gradient(135deg, #7b3fff 0%, #ec4899 100%)",
        "aurora-btn-alt":
          "linear-gradient(135deg, #06b6d4 0%, #10d9b4 100%)",
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(168,85,247,0.5)",
        "glow-cyan": "0 0 40px -10px rgba(6,182,212,0.5)",
        "glow-pink": "0 0 40px -10px rgba(236,72,153,0.5)",
      },
      keyframes: {
        "blob-drift": {
          "0%, 100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(40px,-30px) scale(1.08)" },
          "66%": { transform: "translate(-30px,20px) scale(0.95)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-14px) rotate(2deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.8)", opacity: "0.8" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "blob-drift": "blob-drift 18s ease-in-out infinite",
        "blob-drift-slow": "blob-drift 26s ease-in-out infinite",
        "float-slow": "float-slow 6s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        "pulse-ring": "pulse-ring 2.4s ease-out infinite",
        "fade-up": "fade-up 0.6s ease-out both",
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        nexus: {
          "color-scheme": "dark",
          "primary":         "#a855f7",
          "primary-content": "#ffffff",
          "secondary":       "#06b6d4",
          "secondary-content":"#ffffff",
          "accent":          "#ec4899",
          "accent-content":  "#ffffff",
          "neutral":         "#1a1530",
          "neutral-content": "#e8e4f5",
          "base-100":        "#120d1f",
          "base-200":        "#0c081a",
          "base-300":        "#1f1838",
          "base-content":    "#f0ecf9",
          "info":            "#06b6d4",
          "success":         "#10d9b4",
          "warning":         "#fbbf24",
          "error":           "#fb7185",
          "--rounded-box":   "1rem",
          "--rounded-btn":   "0.6rem",
          "--rounded-badge": "0.6rem",
        },
      },
    ],
  },
};
