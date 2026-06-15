import React, { useState } from "react"
import type { FilterName } from "../../lib/types"
import { PanelHeader } from "../shared/PanelHeader"

const FILTERS: FilterName[] = [
  "Vivid", "Playa", "Honey", "Isla",
  "Desert", "Clay", "Palma", "Blush",
  "Alpaca", "Modena", "West", "Metro",
  "Reel", "Bazaar", "Ollie", "Onyx",
  "Eiffel", "Vogue", "Vista",
]

const FiltersIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
  </svg>
)

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: (filter: FilterName) => void
}

export function FilterView({ selectedCount, onBack, onStart }: Props) {
  const [selected, setSelected] = useState<FilterName>("Vivid")

  return (
    <div className="flex flex-col">
      <PanelHeader title="Filter" icon={<FiltersIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-4">
        <div className="grid grid-cols-4 gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setSelected(f)}
              className={`
                py-2 px-1 rounded-xl text-[12px] font-medium transition-all border
                ${selected === f
                  ? "bg-accent/15 text-accent border-accent/40"
                  : "bg-fill/5 text-text-secondary hover:bg-fill/10 border-transparent hover:border-fill/10"
                }
              `}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={() => onStart(selected)}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          Apply {selected} to {selectedCount} photo{selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </div>
  )
}
