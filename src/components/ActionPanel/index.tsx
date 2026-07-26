import React, { useState, useRef, useEffect } from "react"
import type { BatchAction } from "../../lib/types"
import { ActionTile } from "./ActionTile"
import {
  FilterDrawer,
  CropDrawer,
  RotateDrawer,
  DescriptionDrawer,
  RevertDrawer,
} from "./Drawers"
import { SettingsView } from "./SettingsView"
import {
  IconEnhance, IconFilter, IconCrop, IconRotate,
  IconDescription, IconRevert, IconSettings, IconClose,
} from "./icons"
import type { Theme } from "../../lib/theme"

/** Which drawer is expanded. "enhance" never lands here — it fires directly. */
type Drawer = null | "filter" | "crop" | "rotate" | "description" | "revert" | "settings"

interface Props {
  selectedCount: number
  googleCount: number
  isCollecting: boolean
  anchorEl: Element | null
  onClose: () => void
  onStartBatch: (action: BatchAction) => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export function ActionPanel({
  selectedCount, googleCount, isCollecting, anchorEl,
  onClose, onStartBatch, theme, onThemeChange,
}: Props) {
  const [drawer, setDrawer] = useState<Drawer>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 60, right: 16 })

  useEffect(() => {
    if (!anchorEl) return
    const rect = anchorEl.getBoundingClientRect()
    setPos({ top: rect.bottom + 10, right: Math.max(8, window.innerWidth - rect.right) })
  }, [anchorEl])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const panel = panelRef.current
      const path = e.composedPath?.() ?? []
      const inside = !!panel && (path.includes(panel) || panel.contains(e.target as Node))
      if (!inside) onClose()
    }
    document.addEventListener("mousedown", handler, true)
    return () => document.removeEventListener("mousedown", handler, true)
  }, [onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      // Escape backs out of a drawer before it closes the whole panel.
      if (drawer) setDrawer(null)
      else onClose()
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [onClose, drawer])

  const dispatch = (action: BatchAction) => {
    onStartBatch(action)
    onClose()
  }

  const toggle = (d: Exclude<Drawer, null>) => setDrawer((cur) => (cur === d ? null : d))

  const empty = selectedCount === 0
  const showScan = isCollecting && googleCount > 0 && selectedCount < googleCount

  return (
    <div
      ref={panelRef}
      style={{ position: "fixed", top: pos.top, right: pos.right, zIndex: 2147483647 }}
      className="w-[620px] max-w-[calc(100vw-24px)] border-3 border-line rounded bg-paper shadow-brut-lg"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b-3 border-line px-4 py-2.5">
        <span className="bulk-label text-[12px] text-ink">
          {empty ? "No photos selected" : `${selectedCount} photo${selectedCount === 1 ? "" : "s"} selected`}
        </span>

        {showScan && (
          <span className="bulk-label border-3 border-line bg-accent px-1.5 py-0.5 text-[9px] text-accent-ink">
            Scanning {selectedCount}/{googleCount}
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => toggle("settings")}
            aria-label="Settings"
            aria-pressed={drawer === "settings"}
            className={`border-3 border-line rounded p-1 [&>svg]:h-4 [&>svg]:w-4 ${
              drawer === "settings" ? "bg-accent text-accent-ink" : "bg-surface text-ink hover:bg-sunken"
            }`}
          >
            <IconSettings />
          </button>
          <button
            onClick={onClose}
            aria-label="Close"
            className="border-3 border-line rounded bg-surface p-1 text-ink hover:bg-sunken [&>svg]:h-4 [&>svg]:w-4"
          >
            <IconClose />
          </button>
        </div>
      </div>

      {empty ? (
        <p className="px-4 py-6 text-[13px] font-bold leading-relaxed text-ink-soft">
          Select some photos in the grid first — shift-click to grab a range.
          The actions light up as soon as there's something to work on.
        </p>
      ) : (
        <>
          {/* Six actions, laid out across the panel rather than stacked */}
          <div className="grid grid-cols-6 gap-2.5 p-4">
            <ActionTile
              label="Enhance" icon={<IconEnhance />} direct
              onClick={() => dispatch({ type: "enhance" })}
            />
            <ActionTile
              label="Filter" icon={<IconFilter />}
              active={drawer === "filter"} onClick={() => toggle("filter")}
            />
            <ActionTile
              label="Crop" icon={<IconCrop />}
              active={drawer === "crop"} onClick={() => toggle("crop")}
            />
            <ActionTile
              label="Rotate" icon={<IconRotate />}
              active={drawer === "rotate"} onClick={() => toggle("rotate")}
            />
            <ActionTile
              label="Describe" icon={<IconDescription />}
              active={drawer === "description"} onClick={() => toggle("description")}
            />
            <ActionTile
              label="Revert" icon={<IconRevert />}
              active={drawer === "revert"} onClick={() => toggle("revert")}
            />
          </div>

          {drawer && drawer !== "settings" && (
            <div className="border-t-3 border-line bg-sunken px-4 py-4">
              {drawer === "filter" && (
                <FilterDrawer
                  selectedCount={selectedCount}
                  onStart={(filter) => dispatch({ type: "filter", filter })}
                />
              )}
              {drawer === "crop" && (
                <CropDrawer
                  selectedCount={selectedCount}
                  onStart={(ratio) => dispatch({ type: "crop", ratio })}
                />
              )}
              {drawer === "rotate" && (
                <RotateDrawer
                  selectedCount={selectedCount}
                  onStart={(direction) => dispatch({ type: "rotate", direction })}
                />
              )}
              {drawer === "description" && (
                <DescriptionDrawer
                  selectedCount={selectedCount}
                  onStart={(text, mode) => dispatch({ type: "description", text, mode })}
                />
              )}
              {drawer === "revert" && (
                <RevertDrawer
                  selectedCount={selectedCount}
                  onStart={() => dispatch({ type: "revert" })}
                />
              )}
            </div>
          )}
        </>
      )}

      {drawer === "settings" && (
        <div className="border-t-3 border-line bg-sunken px-4 py-4">
          <SettingsView theme={theme} onThemeChange={onThemeChange} />
        </div>
      )}
    </div>
  )
}
