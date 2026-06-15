// Panel appearance theme. Persisted synchronously in localStorage so the
// content-script UI can pick it up on first render (chrome.storage is async).

export type Theme = "auto" | "light" | "dark"

const KEY = "bulkTheme"

export function getStoredTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY)
    if (v === "light" || v === "dark" || v === "auto") return v
  } catch {
    /* ignore */
  }
  return "auto"
}

export function setStoredTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* ignore */
  }
}

// "auto" follows the OS / Google Photos color scheme.
export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "auto") return theme
  try {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"
  } catch {
    return "dark"
  }
}
