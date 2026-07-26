/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{tsx,ts}", "./contents/**/*.{tsx,ts}"],
  theme: {
    extend: {
      colors: {
        paper: "var(--bulk-paper)",
        surface: "var(--bulk-surface)",
        sunken: "var(--bulk-sunken)",
        ink: {
          DEFAULT: "var(--bulk-ink)",
          soft: "var(--bulk-ink-soft)"
        },
        line: "var(--bulk-line)",
        accent: {
          DEFAULT: "rgb(var(--bulk-accent) / <alpha-value>)",
          ink: "var(--bulk-accent-ink)"
        },
        warn: "rgb(var(--bulk-warn) / <alpha-value>)"
      },
      borderRadius: {
        // Neo-brutalism is square. A hair of rounding only, so it doesn't
        // read as a rendering bug.
        sm: "2px",
        DEFAULT: "3px"
      },
      boxShadow: {
        // Hard offset shadows — no blur, no spread, no alpha.
        brut: "4px 4px 0 0 var(--bulk-shadow)",
        "brut-lg": "6px 6px 0 0 var(--bulk-shadow)",
        "brut-sm": "2px 2px 0 0 var(--bulk-shadow)"
      },
      borderWidth: {
        3: "3px"
      }
    }
  },
  plugins: []
}
