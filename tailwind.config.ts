import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Navy — dark neutral for backgrounds, text, dark-mode surfaces
        navy: {
          50: "#f0f1f8",
          100: "#d8dae8",
          200: "#b4b8d1",
          300: "#8e93b8",
          400: "#6b70a0",
          500: "#4f5489",
          600: "#3d4172",
          700: "#30335a",
          800: "#222444",
          900: "#161830",
          950: "#0c0d1d",
        },
        // Accent — gold for CTAs, links, active states
        accent: {
          50: "#fdf8f0",
          100: "#f9edda",
          200: "#f0d9b3",
          300: "#e4c08a",
          400: "#d4a862",
          500: "#c9954c",
          600: "#b07e3a",
          700: "#946731",
          800: "#7a5429",
          900: "#5e4120",
        },
        // Warm — amber/gold for highlights, featured badges, secondary CTAs
        warm: {
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-poppins)", "var(--font-inter)", "sans-serif"],
      },
      fontSize: {
        "display": ["3rem", { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "800" }],
        "display-sm": ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "800" }],
        "h1": ["1.875rem", { lineHeight: "1.25", letterSpacing: "-0.015em", fontWeight: "700" }],
        "h2": ["1.5rem", { lineHeight: "1.3", letterSpacing: "-0.01em", fontWeight: "700" }],
        "h3": ["1.25rem", { lineHeight: "1.35", fontWeight: "600" }],
        "body-lg": ["1rem", { lineHeight: "1.6" }],
        "body": ["0.9375rem", { lineHeight: "1.6" }],
        "body-sm": ["0.8125rem", { lineHeight: "1.5" }],
        "caption": ["0.75rem", { lineHeight: "1.5", letterSpacing: "0.01em" }],
        "micro": ["0.6875rem", { lineHeight: "1.4" }],
      },
      boxShadow: {
        "subtle": "0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)",
        "card": "0 2px 8px -2px rgb(0 0 0 / 0.06), 0 1px 3px -1px rgb(0 0 0 / 0.04)",
        "card-hover": "0 12px 28px -6px rgb(0 0 0 / 0.1), 0 4px 10px -4px rgb(0 0 0 / 0.06)",
        "elevated": "0 20px 40px -8px rgb(0 0 0 / 0.12), 0 8px 16px -6px rgb(0 0 0 / 0.06)",
        "glow-accent": "0 4px 24px -4px rgb(201 149 76 / 0.35)",
        "glow-warm": "0 4px 24px -4px rgb(245 158 11 / 0.35)",
        "glow-success": "0 4px 24px -4px rgb(16 185 129 / 0.3)",
        "glow-danger": "0 4px 24px -4px rgb(244 63 94 / 0.3)",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "fade-in-up": "fadeInUp 0.5s ease-out",
        "slide-up": "slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-down": "slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        "scale-in": "scaleIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        "shimmer": "shimmer 1.8s ease-in-out infinite",
        "float": "float 4s ease-in-out infinite",
        "spin-slow": "spin 3s linear infinite",
        "shake": "shake 0.4s ease-in-out",
        "success-pop": "successPop 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        slideDown: {
          "0%": { transform: "translateY(-8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.95)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-4px)" },
          "40%": { transform: "translateX(4px)" },
          "60%": { transform: "translateX(-3px)" },
          "80%": { transform: "translateX(3px)" },
        },
        successPop: {
          "0%": { transform: "scale(0)", opacity: "0" },
          "60%": { transform: "scale(1.15)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      transitionTimingFunction: {
        "expo-out": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
