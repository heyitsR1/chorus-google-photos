import React, { useEffect, useRef } from "react"
import confetti from "canvas-confetti"

interface Props {
  doneCount: number
  actionName: string
  onAddMore?: () => void
  onDismiss: () => void
  // Only the done card shown at the very end (back on the grid at returnUrl)
  // celebrates. The transient done card on the last photo's page — shown right
  // before the tab navigates back — must NOT, or confetti fires twice.
  celebrate?: boolean
}

export function DoneCard({ doneCount, actionName, onAddMore, onDismiss, celebrate = false }: Props) {
  const confettiFiredRef = useRef(false)
  useEffect(() => {
    if (!celebrate || confettiFiredRef.current) return
    confettiFiredRef.current = true
    const colors = ["#8ab4f8", "#aecbfa", "#ffffff", "#4285f4"]
    const end = Date.now() + 1800
    let rafId: number
    const frame = () => {
      confetti({ particleCount: 3, angle: 60, spread: 60, origin: { x: 0, y: 0.6 }, colors, disableForReducedMotion: true, zIndex: 2147483647 })
      confetti({ particleCount: 3, angle: 120, spread: 60, origin: { x: 1, y: 0.6 }, colors, disableForReducedMotion: true, zIndex: 2147483647 })
      if (Date.now() < end) rafId = requestAnimationFrame(frame)
    }
    rafId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafId)
  }, [celebrate])

  return (
    <div
      style={{
        position: "fixed",
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2147483647,
        padding: "1.5px",
        borderRadius: "100px",
        background: "linear-gradient(135deg, #34A853, #4285F4)",
        boxShadow: "0 0 18px 3px rgba(52,168,83,0.30)",
      }}
    >
      <div
        className="flex items-center gap-3 px-3 py-2.5 bg-panel-bg"
        style={{ borderRadius: "98px", minWidth: 280, maxWidth: 420 }}
      >
        <div
          className="flex items-center justify-center shrink-0 text-white"
          style={{ width: 40, height: 40, borderRadius: "50%", background: "#34A853", flexShrink: 0 }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-semibold text-text-primary">All done!</div>
          <div className="text-[12px] text-text-secondary">
            {doneCount} · {actionName}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div
            aria-hidden="true"
            className="flex items-center justify-center shrink-0"
            style={{ width: 32, height: 32, borderRadius: "50%", border: "2px solid #34A853" }}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="#34A853" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          {onAddMore && (
            <button
              onClick={onAddMore}
              className="flex items-center justify-center rounded-full hover:bg-fill/10 text-text-secondary hover:text-text-primary transition-colors"
              style={{ width: 32, height: 32 }}
              aria-label="Add another action"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </button>
          )}
          <button
            onClick={onDismiss}
            className="flex items-center justify-center rounded-full hover:bg-fill/10 text-text-secondary hover:text-text-primary transition-colors"
            style={{ width: 32, height: 32 }}
            aria-label="Dismiss"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
