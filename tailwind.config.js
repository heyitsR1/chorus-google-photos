/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{tsx,ts}", "./contents/**/*.{tsx,ts}"],
  theme: {
    extend: {
      colors: {
        panel: {
          bg: "var(--bulk-panel-bg)",
          surface: "var(--bulk-panel-surface)",
          border: "var(--bulk-panel-border)",
          divider: "var(--bulk-panel-divider)"
        },
        text: {
          primary: "var(--bulk-text-primary)",
          secondary: "var(--bulk-text-secondary)"
        },
        accent: {
          DEFAULT: "rgb(var(--bulk-accent) / <alpha-value>)",
          dark: "var(--bulk-accent-dark)"
        },
        // Theme-aware overlay fill (white on dark, black on light).
        fill: "rgb(var(--bulk-fill) / <alpha-value>)"
      },
      fontFamily: {
        google: ['"Google Sans"', '"Roboto"', "sans-serif"]
      },
      borderRadius: {
        pill: "100px"
      }
    }
  },
  plugins: []
}

