import React, { useState, useRef, useEffect } from "react"
import type { PanelView, FilterName, CropRatio, RotateDirection, BatchAction } from "../../lib/types"
import { MainMenu } from "./MainMenu"
import { EnhanceView } from "./EnhanceView"
import { FilterView } from "./FilterView"
import { CropView } from "./CropView"
import { RotateView } from "./RotateView"
import { DescriptionView } from "./DescriptionView"
import { RevertView } from "./RevertView"
import { SettingsView } from "./SettingsView"
import type { Theme } from "../../lib/theme"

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

export function ActionPanel({ selectedCount, googleCount, isCollecting, anchorEl, onClose, onStartBatch, theme, onThemeChange }: Props) {
  const [view, setView] = useState<PanelView>("main")
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 60, right: 16 })

  useEffect(() => {
    if (!anchorEl) return
    const rect = anchorEl.getBoundingClientRect()
    setPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) })
  }, [anchorEl])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const panel = panelRef.current
      const path = e.composedPath?.() ?? []
      const clickedInside =
        !!panel && (path.includes(panel) || panel.contains(e.target as Node))

      if (!clickedInside) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handler, true)
    return () => document.removeEventListener("mousedown", handler, true)
  }, [onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [onClose])

  const goBack = () => setView("main")

  const dispatch = (action: BatchAction) => {
    onStartBatch(action)
    onClose()
  }

  const showCollecting = isCollecting && googleCount > 0 && selectedCount < googleCount

  return (
    <div
      ref={panelRef}
      style={{ position: "fixed", top: pos.top, right: pos.right, zIndex: 2147483647 }}
      className="w-[360px] rounded-2xl bg-panel-bg shadow-2xl shadow-black/60 border border-panel-border overflow-hidden"
    >
      {showCollecting && (
        <div className="flex items-center gap-2 px-4 py-2 bg-accent/10 border-b border-panel-border text-[12px] text-text-secondary">
          <svg className="w-3 h-3 animate-spin text-accent shrink-0" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
          <span>Scanning… {selectedCount} of {googleCount} photos found</span>
        </div>
      )}
      {view === "main" && (
        <MainMenu selectedCount={selectedCount} onNavigate={setView} />
      )}
      {view === "enhance" && (
        <EnhanceView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={() => dispatch({ type: "enhance" })}
        />
      )}
      {view === "filter" && (
        <FilterView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={(filter) => dispatch({ type: "filter", filter })}
        />
      )}
      {view === "crop" && (
        <CropView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={(ratio) => dispatch({ type: "crop", ratio })}
        />
      )}
      {view === "rotate" && (
        <RotateView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={(direction) => dispatch({ type: "rotate", direction })}
        />
      )}
      {view === "description" && (
        <DescriptionView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={(text, mode) => dispatch({ type: "description", text, mode })}
        />
      )}
      {view === "revert" && (
        <RevertView
          selectedCount={selectedCount}
          onBack={goBack}
          onStart={() => dispatch({ type: "revert" })}
        />
      )}
      {view === "settings" && (
        <SettingsView onBack={goBack} theme={theme} onThemeChange={onThemeChange} />
      )}
    </div>
  )
}
