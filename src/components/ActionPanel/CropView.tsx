import React, { useState } from "react"
import type { CropRatio } from "../../lib/types"
import { PanelHeader } from "../shared/PanelHeader"

const RATIOS: CropRatio[] = [
  { label: "1:1",  sublabel: "Square",    ratio: "1:1",  width: 1,    height: 1    },
  { label: "4:5",  sublabel: "Instagram", ratio: "4:5",  width: 0.8,  height: 1    },
  { label: "9:16", sublabel: "Stories",   ratio: "9:16", width: 0.56, height: 1    },
  { label: "16:9", sublabel: "Wide",      ratio: "16:9", width: 1,    height: 0.56 },
  { label: "4:3",  sublabel: "Classic",   ratio: "4:3",  width: 1,    height: 0.75 },
  { label: "3:2",  sublabel: "Photo",     ratio: "3:2",  width: 1,    height: 0.67 },
  { label: "5:4",  sublabel: "Print",     ratio: "5:4",  width: 1,    height: 0.8  },
  { label: "3:4",  sublabel: "Portrait",  ratio: "3:4",  width: 0.75, height: 1    },
  { label: "2:3",  sublabel: "Portrait+", ratio: "2:3",  width: 0.67, height: 1    },
]

const THUMB = 36

const CropIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2" />
  </svg>
)

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: (ratio: CropRatio) => void
}

export function CropView({ selectedCount, onBack, onStart }: Props) {
  const [selected, setSelected] = useState<CropRatio>(RATIOS[0])

  return (
    <div className="flex flex-col">
      <PanelHeader title="Crop" icon={<CropIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          {RATIOS.map((r) => {
            const isSelected = r.ratio === selected.ratio
            const w = r.width >= r.height ? THUMB : Math.round(THUMB * (r.width / r.height))
            const h = r.height >= r.width ? THUMB : Math.round(THUMB * (r.height / r.width))
            return (
              <button
                key={r.ratio}
                onClick={() => setSelected(r)}
                className={`
                  flex flex-col items-center justify-center gap-2 py-3 rounded-xl transition-all border
                  ${isSelected
                    ? "bg-accent/15 border-accent/40"
                    : "bg-fill/5 border-transparent hover:bg-fill/10 hover:border-fill/10"
                  }
                `}
              >
                <div
                  className={`rounded-[3px] border-[2px] transition-colors ${
                    isSelected ? "border-accent" : "border-text-secondary/40"
                  }`}
                  style={{ width: w, height: h }}
                />
                <div className="text-center leading-tight">
                  <div className={`text-[12px] font-semibold ${isSelected ? "text-accent" : "text-text-primary"}`}>
                    {r.label}
                  </div>
                  <div className="text-[10px] text-text-secondary">{r.sublabel}</div>
                </div>
              </button>
            )
          })}
        </div>
        <p className="text-[12px] text-text-secondary leading-relaxed">
          Each photo will be cropped to the selected ratio. Undo individually in Google Photos.
        </p>
        <button
          onClick={() => onStart(selected)}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          Apply {selected.label} to {selectedCount} photo{selectedCount !== 1 ? "s" : ""}
        </button>
      </div>
    </div>
  )
}
