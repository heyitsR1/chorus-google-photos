import React, { useState } from "react"
import type { RotateDirection } from "../../lib/types"
import { PanelHeader } from "../shared/PanelHeader"

const RotateIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
)

const DIRECTIONS: { id: RotateDirection; label: string; icon: React.ReactNode }[] = [
  {
    id: "right",
    label: "Rotate right",
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
    ),
  },
  {
    id: "flip",
    label: "Flip",
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v18" />
        <path d="M16 7l3 5-3 5" />
        <path d="M8 7l-3 5 3 5" />
      </svg>
    ),
  },
  {
    id: "left",
    label: "Rotate left",
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12a9 9 0 1 0 9-9c-2.52 0-4.93 1-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </svg>
    ),
  },
]

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: (direction: RotateDirection) => void
}

export function RotateView({ selectedCount, onBack, onStart }: Props) {
  const [selected, setSelected] = useState<RotateDirection>("right")
  const current = DIRECTIONS.find((d) => d.id === selected)!

  return (
    <div className="flex flex-col">
      <PanelHeader title="Rotate" icon={<RotateIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          {DIRECTIONS.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelected(d.id)}
              className={`
                flex flex-col items-center gap-2.5 py-4 rounded-xl border transition-all
                ${selected === d.id
                  ? "bg-accent/15 border-accent/40 text-accent"
                  : "bg-fill/5 border-transparent text-text-secondary hover:bg-fill/10 hover:border-fill/10"
                }
              `}
            >
              {d.icon}
              <span className="text-[11px] font-medium leading-tight text-center px-1">{d.label}</span>
            </button>
          ))}
        </div>
        <p className="text-[12px] text-text-secondary">
          Pick a direction. Each photo rotates and saves automatically.
        </p>
        <button
          onClick={() => onStart(selected)}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          {current.label} {selectedCount} photo{selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </div>
  )
}
