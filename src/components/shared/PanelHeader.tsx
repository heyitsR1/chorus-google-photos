import React from "react"

interface Props {
  title: string
  icon?: React.ReactNode
  onBack: () => void
}

export function PanelHeader({ title, icon, onBack }: Props) {
  return (
    <div className="flex items-center gap-2 px-4 py-4">
      <button
        onClick={onBack}
        className="p-1 -ml-1 rounded-full hover:bg-fill/10 text-text-primary transition-colors"
        aria-label="Back"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <span className="text-base font-medium text-text-primary">{title}</span>
      {icon && <span className="text-text-primary">{icon}</span>}
    </div>
  )
}
