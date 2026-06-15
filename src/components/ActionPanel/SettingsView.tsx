import React from "react"
import { PanelHeader } from "../shared/PanelHeader"
import type { Theme } from "../../lib/theme"

const THEME_OPTIONS: { id: Theme; label: string; icon: React.ReactNode }[] = [
  {
    id: "auto",
    label: "Auto",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
  },
  {
    id: "light",
    label: "Light",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="5" strokeLinecap="round" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
      </svg>
    ),
  },
  {
    id: "dark",
    label: "Dark",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
      </svg>
    ),
  },
]

const SettingsIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)


const REPO_URL = "https://github.com/heyitsR1/chorus-google-photos"
const SUPPORT_URL = `${REPO_URL}#support-the-project`

const LINKS: { label: string; href: string; icon: React.ReactNode }[] = [
  {
    label: "View source on GitHub",
    href: REPO_URL,
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  },
  {
    label: "Report an issue",
    href: `${REPO_URL}/issues`,
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  },
  {
    label: "Support the dev",
    href: SUPPORT_URL,
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>,
  },
]

function openLink(href: string) {
  chrome.runtime.sendMessage({ type: "open-tab", url: href })
}

interface Props {
  onBack: () => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export function SettingsView({ onBack, theme, onThemeChange }: Props) {
  return (
    <div className="flex flex-col">
      <PanelHeader title="Settings" icon={<SettingsIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-5">
        {/* Appearance */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-medium text-text-primary">Appearance</span>
            <span className="text-[11px] text-accent capitalize">{theme}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                onClick={() => onThemeChange(t.id)}
                className={`flex flex-col items-center gap-2 py-3 rounded-xl border transition-all ${
                  theme === t.id
                    ? "bg-accent/15 border-accent/40 text-accent"
                    : "bg-fill/5 border-transparent text-text-secondary hover:bg-fill/10 hover:border-fill/10"
                }`}
              >
                {t.icon}
                <span className="text-[12px] font-medium">{t.label}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-text-secondary mt-2">Auto follows Photos' theme.</p>
        </div>

        {/* Links */}
        <div className="flex flex-col border-t border-panel-border pt-2">
          {LINKS.map((link) => (
            <button
              key={link.label}
              onClick={() => openLink(link.href)}
              className="flex items-center gap-3 py-3 text-[13px] text-text-secondary hover:text-text-primary transition-colors text-left"
            >
              <span className="text-text-secondary">{link.icon}</span>
              {link.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
