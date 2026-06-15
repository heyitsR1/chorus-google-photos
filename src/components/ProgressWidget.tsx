import React, { useEffect, useRef, useState } from "react"
import type { BatchState } from "../lib/types"
import { getActionName } from "../lib/format"
import { DoneCard } from "./DoneCard"

interface Props {
  state: BatchState
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onDismiss: () => void
  onAddMore?: () => void
}

// Module-level: survives component remounts (brief isRunning gaps between photos).
// Reset only when a genuinely new batch starts (currentIndex rewinds to 0).
//
// Per-photo processing does a FULL PAGE RELOAD (cdpNavigate), which wipes this
// module entirely. Persist to localStorage (synchronous, survives reload, scoped
// to photos.google.com) so progress doesn't visibly regress on the next mount.
const PROG_KEY = "bulkProgressCache"

interface ProgState { value: number; batchStartTs: number; lastIndex: number }

function loadProg(): ProgState {
  try {
    const raw = localStorage.getItem(PROG_KEY)
    if (raw) return JSON.parse(raw) as ProgState
  } catch {
    // localStorage unavailable or corrupt — fall through to defaults
  }
  return { value: 0, batchStartTs: -1, lastIndex: -1 }
}

function saveProg(p: ProgState): void {
  try {
    localStorage.setItem(PROG_KEY, JSON.stringify(p))
  } catch {
    // ignore — progress display just won't persist across this reload
  }
}

const _prog = loadProg()

// Psychologically optimized progress — Harrison et al. 2007 "Rethinking the Progress Bar":
//  • Never 0%: ease-out boost to 10% on start
//  • Always moving: lerp + guaranteed minimum velocity so gap=0 never freezes the ring
//  • Accelerates 70–90%: perceived ~11% faster than linear
//  • Hard cap 99%: never claims done before reality
function useAnimatedProgress(
  currentIndex: number,
  totalPhotos: number,
  isRunning: boolean,
  isPaused: boolean,
  isDone: boolean,
): number {
  const [display, setDisplay] = useState(() => _prog.value)
  const rafRef = useRef<number | undefined>()
  const lastTsRef = useRef(0)
  const lastSaveRef = useRef(0)

  // Detect a new batch (index rewound to 0 from non-zero)
  useEffect(() => {
    if (currentIndex === 0 && _prog.lastIndex > 0) {
      _prog.value = 0
      _prog.batchStartTs = -1
    }
    _prog.lastIndex = currentIndex
    saveProg(_prog)
  }, [currentIndex])

  // On page reinject mid-batch: _prog.value is restored from localStorage (see
  // loadProg above). It was already AHEAD of this photo's realPct before the
  // reload (soft-target overshoot), so take whichever is larger — never regress
  // the displayed percentage, and never show less than reality.
  useEffect(() => {
    if (isRunning && totalPhotos > 0 && currentIndex > 0) {
      const realPct = (currentIndex / totalPhotos) * 100
      if (_prog.value < realPct) {
        _prog.value = realPct
        saveProg(_prog)
      }
      setDisplay(Math.round(_prog.value))
    }
  }, [isRunning, currentIndex, totalPhotos])

  useEffect(() => {
    if (!isRunning || isDone || totalPhotos === 0) return

    const tick = (ts: number) => {
      if (_prog.batchStartTs < 0) _prog.batchStartTs = ts
      if (!lastTsRef.current) lastTsRef.current = ts
      const dt = (ts - lastTsRef.current) / 1000
      lastTsRef.current = ts

      const realPct = (currentIndex / totalPhotos) * 100
      const stepSize = 100 / totalPhotos

      // Initial ease-out: 0→10% in ~0.8s
      const elapsed = (ts - _prog.batchStartTs) / 1000
      const boostFloor = 10 * (1 - Math.exp(-elapsed * 4))

      // Soft target: up to 1.5 photos ahead — bridges between-photo gaps.
      // Bar is allowed to drift past this (see min velocity), so it never stalls.
      const softTarget = Math.min(Math.max(boostFloor, realPct + stepSize * 1.5), 99)

      const cur = _prog.value
      const gap = softTarget - cur

      // Speed curve (Harrison: acceleration in final stretch feels ~11% faster)
      let speed: number
      if (cur < realPct - 1) speed = 80     // fast catch-up to real progress
      else if (cur >= 90)    speed = 1.5    // hold back near 99
      else if (cur >= 75)    speed = 10     // accelerated final stretch
      else if (cur >= 70)    speed = 7
      else                   speed = 4      // normal drift

      // When paused: ultra-slow creep so the ring is never completely frozen
      if (isPaused) speed = 0.08

      // Always advance ≥ 0.15 %/s — impossible to stall.
      const MIN_VEL = 0.15
      const advance = gap > 0
        ? Math.max(isPaused ? 0 : MIN_VEL * dt, Math.min(gap, speed * dt))
        : isPaused ? 0 : MIN_VEL * dt * 0.2

      _prog.value = Math.min(99, Math.max(cur, cur + advance))
      setDisplay(Math.round(_prog.value))
      if (ts - lastSaveRef.current > 250) {
        saveProg(_prog)
        lastSaveRef.current = ts
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      lastTsRef.current = 0
    }
  }, [currentIndex, totalPhotos, isRunning, isPaused])

  if (currentIndex >= totalPhotos && totalPhotos > 0) return 100
  return display
}

const RING_R = 15
const RING_CIRC = 2 * Math.PI * RING_R

const CircularProgress = ({ pct, isPaused }: { pct: number; isPaused: boolean }) => {
  const offset = RING_CIRC * (1 - pct / 100)
  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: 42, height: 42 }}>
      <svg
        width="42" height="42" viewBox="0 0 42 42"
        style={{ transform: "rotate(-90deg)", position: "absolute", inset: 0 }}
      >
        <circle cx="21" cy="21" r={RING_R} fill="none" stroke="var(--bulk-panel-divider)" strokeWidth="2.5" />
        <circle
          cx="21" cy="21" r={RING_R}
          fill="none"
          stroke={isPaused ? "#9aa0a6" : "#8ab4f8"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={RING_CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.4s ease-out, stroke 0.3s ease" }}
        />
      </svg>
      <span
        className="text-[10px] font-semibold tabular-nums"
        style={{ color: isPaused ? "var(--bulk-text-secondary)" : "var(--bulk-text-primary)", position: "relative", zIndex: 1 }}
      >
        {pct}%
      </span>
    </div>
  )
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  enhance: (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19,9 L20.25,6.25 L23,5 L20.25,3.75 L19,1 L17.75,3.75 L15,5 L17.75,6.25 L19,9 Z M11.5,9.5 L9,4 L6.5,9.5 L1,12 L6.5,14.5 L9,20 L11.5,14.5 L17,12 L11.5,9.5 Z M19,15 L17.75,17.75 L15,19 L17.75,20.25 L19,23 L20.25,20.25 L23,19 L20.25,17.75 L19,15 Z" />
    </svg>
  ),
  filter: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
    </svg>
  ),
  crop: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 2v14a2 2 0 002 2h14M18 22V8a2 2 0 00-2-2H2" />
    </svg>
  ),
  rotate: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  description: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  ),
  revert: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
}

export function ProgressWidget({ state, onPause, onResume, onStop, onDismiss, onAddMore }: Props) {
  const { isRunning, isPaused, currentIndex, totalPhotos, skipped, action } = state
  const isDone = currentIndex >= totalPhotos && totalPhotos > 0

  const animatedPct = useAnimatedProgress(currentIndex, totalPhotos, isRunning, isPaused, isDone)

  if (!isRunning) return null

  const actionType = action?.type ?? "enhance"
  const actionName = getActionName(action)

  if (isDone) {
    return (
      <DoneCard
        doneCount={currentIndex - skipped}
        actionName={actionName}
        onAddMore={onAddMore}
        onDismiss={onDismiss}
      />
    )
  }

  const displayPct = animatedPct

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
        background: isPaused
          ? "rgba(255,255,255,0.12)"
          : "conic-gradient(from 0deg, #4285F4, #34A853, #FBBC05, #EA4335, #4285F4)",
        boxShadow: isPaused
          ? "none"
          : "0 0 16px 2px rgba(66,133,244,0.25)",
      }}
    >
      <div
        className="flex items-center gap-3 px-3 py-2.5 bg-panel-bg"
        style={{ borderRadius: "98px", minWidth: 280, maxWidth: 420 }}
      >
        {/* Action icon */}
        <div
          className="flex items-center justify-center shrink-0 text-white"
          style={{
            width: 40, height: 40, borderRadius: "50%",
            background: "#4285F4",
            flexShrink: 0,
          }}
        >
          {ACTION_ICONS[actionType] ?? ACTION_ICONS.enhance}
        </div>

        {/* Label */}
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-semibold truncate text-text-primary">
            {isPaused ? "Paused" : actionName}
          </div>
          <div className="text-[12px] tabular-nums text-text-secondary">
            Photo {currentIndex + 1} of {totalPhotos}
          </div>
        </div>

        {/* Ring + controls */}
        <div className="flex items-center gap-1 shrink-0">
          <CircularProgress pct={displayPct} isPaused={isPaused} />
          <button
            onClick={isPaused ? onResume : onPause}
            className="flex items-center justify-center rounded-full hover:bg-fill/10 text-text-secondary hover:text-text-primary transition-colors"
            style={{ width: 32, height: 32 }}
            aria-label={isPaused ? "Resume" : "Pause"}
          >
            {isPaused ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7L8 5z" /></svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
            )}
          </button>
          <button
            onClick={onStop}
            className="flex items-center justify-center rounded-full hover:bg-fill/10 text-text-secondary hover:text-text-primary transition-colors"
            style={{ width: 32, height: 32 }}
            aria-label="Stop"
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
