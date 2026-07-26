import React from "react"
import type { Theme } from "../../lib/theme"

const REPO_URL = "https://github.com/heyitsR1/chorus-google-photos"
const SUPPORT_URL = "https://buymemomo.com/aarohan"

const THEMES: { id: Theme; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "light", label: "Paper" },
  { id: "dark", label: "Ink" },
]

const LINKS: { label: string; href: string }[] = [
  { label: "Source ↗", href: REPO_URL },
  { label: "Report a bug ↗", href: `${REPO_URL}/issues` },
  { label: "Support the dev ↗", href: SUPPORT_URL },
]

function openLink(href: string) {
  chrome.runtime.sendMessage({ type: "open-tab", url: href })
}

interface Props {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export function SettingsView({ theme, onThemeChange }: Props) {
  return (
    <div className="flex items-start gap-6">
      <div>
        <p className="bulk-label mb-2 text-[10px] text-ink-soft">Appearance</p>
        <div className="flex gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => onThemeChange(t.id)}
              aria-pressed={theme === t.id}
              className={[
                "border-3 border-line rounded px-3 py-2 text-[12px] font-bold transition-transform duration-75",
                theme === t.id
                  ? "translate-x-[2px] translate-y-[2px] bg-accent text-accent-ink shadow-none"
                  : "bg-surface text-ink shadow-brut-sm hover:bg-sunken",
              ].join(" ")}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ml-auto text-right">
        <p className="bulk-label mb-2 text-[10px] text-ink-soft">Chorus · MIT</p>
        <div className="flex flex-col items-end gap-1.5">
          {LINKS.map((l) => (
            <button
              key={l.label}
              onClick={() => openLink(l.href)}
              className="text-[12px] font-bold text-ink underline decoration-2 underline-offset-2 hover:text-accent"
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
