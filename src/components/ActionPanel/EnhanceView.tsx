import React from "react"
import { PanelHeader } from "../shared/PanelHeader"

const SparklesIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19,9 L20.25,6.25 L23,5 L20.25,3.75 L19,1 L17.75,3.75 L15,5 L17.75,6.25 L19,9 Z M11.5,9.5 L9,4 L6.5,9.5 L1,12 L6.5,14.5 L9,20 L11.5,14.5 L17,12 L11.5,9.5 Z M19,15 L17.75,17.75 L15,19 L17.75,20.25 L19,23 L20.25,20.25 L23,19 L20.25,17.75 L19,15 Z" />
  </svg>
)

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: () => void
}

export function EnhanceView({ selectedCount, onBack, onStart }: Props) {
  return (
    <div className="flex flex-col">
      <PanelHeader title="Enhance" icon={<SparklesIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-4">
        <p className="text-[13px] text-text-secondary leading-relaxed">
          Applies Google Photos' Auto Enhance to each selected photo. Balances light, color, and contrast.
        </p>
        <button
          onClick={() => onStart()}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          Enhance {selectedCount} photo{selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </div>
  )
}
