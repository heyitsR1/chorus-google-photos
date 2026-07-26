import React from "react"

interface Props {
  label: string
  icon: React.ReactNode
  active?: boolean
  disabled?: boolean
  /** Direct actions fire immediately; the rest open an options drawer. */
  direct?: boolean
  onClick: () => void
}

export function ActionTile({ label, icon, active, disabled, direct, onClick }: Props) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-pressed={active}
      className={[
        "group relative flex flex-col items-center justify-center gap-2",
        "h-[86px] border-3 border-line rounded",
        "transition-transform duration-75",
        disabled
          ? "opacity-40 cursor-not-allowed bg-surface"
          : active
            // Pressed-in: shadow removed and shifted, so it reads as depressed.
            ? "bg-accent text-accent-ink translate-x-[3px] translate-y-[3px] shadow-none"
            : "bg-surface text-ink shadow-brut hover:bg-accent hover:text-accent-ink active:translate-x-[3px] active:translate-y-[3px] active:shadow-none cursor-pointer",
      ].join(" ")}
    >
      <span className="[&>svg]:w-6 [&>svg]:h-6">{icon}</span>
      <span className="bulk-label text-[11px] leading-none">{label}</span>

      {direct && !disabled && (
        <span
          aria-hidden="true"
          title="Runs immediately"
          className="absolute top-1 right-1 text-[9px] font-black leading-none opacity-45"
        >
          ⏎
        </span>
      )}
    </button>
  )
}
