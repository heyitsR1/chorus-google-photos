import React from "react"
import { PanelHeader } from "../shared/PanelHeader"

const RevertIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: () => void
}

export function RevertView({ selectedCount, onBack, onStart }: Props) {
  return (
    <div className="flex flex-col">
      <PanelHeader title="Revert" icon={<RevertIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-4">
        <p className="text-[13px] text-text-secondary leading-relaxed">
          Restores each photo to its original, before any edits were applied.
        </p>
        <button
          onClick={onStart}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          Revert {selectedCount} photo{selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </div>
  )
}
