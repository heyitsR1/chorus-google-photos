import React, { useState } from "react"
import { PanelHeader } from "../shared/PanelHeader"

const DescIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
  </svg>
)

const MAX = 1000

interface Props {
  selectedCount: number
  onBack: () => void
  onStart: (text: string, mode: "append" | "replace") => void
}

export function DescriptionView({ selectedCount, onBack, onStart }: Props) {
  const [text, setText] = useState("")
  const [mode, setMode] = useState<"append" | "replace">("append")
  const canSubmit = text.trim().length > 0

  return (
    <div className="flex flex-col">
      <PanelHeader title="Description" icon={<DescIcon />} onBack={onBack} />
      <div className="px-4 pb-5 flex flex-col gap-3">
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX))}
            placeholder="e.g. Lapland — March 2026 · @handle"
            rows={4}
            className="w-full rounded-xl bg-fill/5 border border-panel-border text-[13px] text-text-primary placeholder:text-text-secondary/50 px-3 pt-2.5 pb-7 resize-none focus:outline-none focus:border-accent/40 transition-colors"
          />
          <span className="absolute bottom-2.5 right-3 text-[11px] text-text-secondary pointer-events-none">
            {text.length} / {MAX}
          </span>
        </div>

        <div className="flex rounded-xl border border-panel-border overflow-hidden">
          {(["append", "replace"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 text-[13px] font-medium capitalize transition-colors ${
                mode === m
                  ? "bg-accent/15 text-accent"
                  : "text-text-secondary hover:bg-fill/5"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <p className="text-[12px] text-text-secondary">
          {mode === "append"
            ? "Append adds to existing descriptions on a new line."
            : "Replace overwrites any existing description on each photo."}
        </p>

        <button
          onClick={() => canSubmit && onStart(text.trim(), mode)}
          disabled={!canSubmit}
          className={`w-full py-3 rounded-xl font-medium text-[14px] transition-all ${
            canSubmit
              ? "bg-accent text-accent-dark hover:brightness-110 active:scale-[0.98]"
              : "bg-fill/8 text-text-secondary/60 cursor-not-allowed"
          }`}
        >
          {canSubmit
            ? `Add description to ${selectedCount} photo${selectedCount !== 1 ? "s" : ""}`
            : "Enter a description first"}
        </button>
      </div>
    </div>
  )
}
