import React, { useState } from "react"
import type { CropRatio, FilterName, RotateDirection } from "../../lib/types"

// ── Shared brutalist primitives ───────────────────────────────────────────────

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={[
        "border-3 border-line rounded px-2 py-2 text-[12px] font-bold transition-transform duration-75",
        selected
          ? "bg-accent text-accent-ink translate-x-[2px] translate-y-[2px] shadow-none"
          : "bg-surface text-ink shadow-brut-sm hover:bg-sunken active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
      ].join(" ")}
    >
      {children}
    </button>
  )
}

export function GoButton({
  children,
  onClick,
  tone = "accent",
}: {
  children: React.ReactNode
  onClick: () => void
  tone?: "accent" | "warn"
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "w-full border-3 border-line rounded py-3 bulk-label text-[13px] shadow-brut",
        "transition-transform duration-75 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none",
        tone === "warn" ? "bg-warn text-[#0a0a0a]" : "bg-accent text-accent-ink",
      ].join(" ")}
    >
      {children}
    </button>
  )
}

function plural(n: number) {
  return `${n} PHOTO${n === 1 ? "" : "S"}`
}

// ── Filter ────────────────────────────────────────────────────────────────────

const FILTERS: FilterName[] = [
  "Vivid", "Playa", "Honey", "Isla", "Desert", "Clay", "Palma",
  "Blush", "Alpaca", "Modena", "West", "Metro", "Reel", "Bazaar",
  "Ollie", "Onyx", "Eiffel", "Vogue", "Vista",
]

export function FilterDrawer({
  selectedCount,
  onStart,
}: {
  selectedCount: number
  onStart: (f: FilterName) => void
}) {
  const [sel, setSel] = useState<FilterName>("Vivid")
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-7 gap-2">
        {FILTERS.map((f) => (
          <Chip key={f} selected={sel === f} onClick={() => setSel(f)}>
            {f}
          </Chip>
        ))}
      </div>
      <GoButton onClick={() => onStart(sel)}>
        Apply {sel} to {plural(selectedCount)}
      </GoButton>
    </div>
  )
}

// ── Crop ──────────────────────────────────────────────────────────────────────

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

const THUMB = 26

export function CropDrawer({
  selectedCount,
  onStart,
}: {
  selectedCount: number
  onStart: (r: CropRatio) => void
}) {
  const [sel, setSel] = useState<CropRatio>(RATIOS[0])
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-9 gap-2">
        {RATIOS.map((r) => {
          const on = r.ratio === sel.ratio
          const w = r.width >= r.height ? THUMB : Math.round(THUMB * (r.width / r.height))
          const h = r.height >= r.width ? THUMB : Math.round(THUMB * (r.height / r.width))
          return (
            <button
              key={r.ratio}
              onClick={() => setSel(r)}
              aria-pressed={on}
              className={[
                "flex flex-col items-center justify-center gap-1.5 border-3 border-line rounded py-2.5",
                "transition-transform duration-75",
                on
                  ? "bg-accent text-accent-ink translate-x-[2px] translate-y-[2px] shadow-none"
                  : "bg-surface text-ink shadow-brut-sm hover:bg-sunken active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
              ].join(" ")}
            >
              <span
                className="border-[3px] border-current block"
                style={{ width: w, height: h }}
              />
              <span className="text-[11px] font-black leading-none">{r.label}</span>
              <span className="text-[8px] font-bold uppercase leading-none opacity-70">
                {r.sublabel}
              </span>
            </button>
          )
        })}
      </div>
      <GoButton onClick={() => onStart(sel)}>
        Crop {plural(selectedCount)} to {sel.label}
      </GoButton>
    </div>
  )
}

// ── Rotate ────────────────────────────────────────────────────────────────────

const DIRECTIONS: { id: RotateDirection; label: string; glyph: string }[] = [
  { id: "left",  label: "Rotate left",  glyph: "⤺" },
  { id: "right", label: "Rotate right", glyph: "⤻" },
  { id: "flip",  label: "Flip",         glyph: "⇄" },
]

export function RotateDrawer({
  selectedCount,
  onStart,
}: {
  selectedCount: number
  onStart: (d: RotateDirection) => void
}) {
  const [sel, setSel] = useState<RotateDirection>("right")
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        {DIRECTIONS.map((d) => (
          <Chip key={d.id} selected={sel === d.id} onClick={() => setSel(d.id)}>
            <span className="mr-1.5 text-[15px] leading-none">{d.glyph}</span>
            {d.label}
          </Chip>
        ))}
      </div>
      <GoButton onClick={() => onStart(sel)}>
        {DIRECTIONS.find((d) => d.id === sel)!.label} — {plural(selectedCount)}
      </GoButton>
    </div>
  )
}

// ── Description ───────────────────────────────────────────────────────────────

export function DescriptionDrawer({
  selectedCount,
  onStart,
}: {
  selectedCount: number
  onStart: (text: string, mode: "append" | "replace") => void
}) {
  const [text, setText] = useState("")
  const [mode, setMode] = useState<"append" | "replace">("replace")

  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="e.g. Lapland — March 2026"
        className="w-full border-3 border-line rounded bg-surface text-ink px-3 py-2.5 text-[13px] font-medium resize-none outline-none placeholder:text-ink-soft focus:shadow-brut-sm"
      />
      <div className="grid grid-cols-2 gap-2">
        <Chip selected={mode === "replace"} onClick={() => setMode("replace")}>
          Replace existing
        </Chip>
        <Chip selected={mode === "append"} onClick={() => setMode("append")}>
          Append to existing
        </Chip>
      </div>
      <GoButton onClick={() => text.trim() && onStart(text.trim(), mode)}>
        {mode === "append" ? "Append to" : "Describe"} {plural(selectedCount)}
      </GoButton>
    </div>
  )
}

// ── Revert (destructive — confirm rather than fire straight away) ──────────────

export function RevertDrawer({
  selectedCount,
  onStart,
}: {
  selectedCount: number
  onStart: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="border-3 border-line rounded bg-sunken px-3 py-2.5 text-[12px] font-bold leading-relaxed text-ink">
        This discards every edit on {plural(selectedCount).toLowerCase()} and restores
        the originals. It cannot be undone from here.
      </p>
      <GoButton tone="warn" onClick={onStart}>
        Revert {plural(selectedCount)} to original
      </GoButton>
    </div>
  )
}
