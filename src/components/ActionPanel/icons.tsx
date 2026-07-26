import React from "react"

// Deliberately chunky, square-capped strokes — not Material's thin round ones.
const s = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.25,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
}

export const IconEnhance = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
    <path d="M18 4l1.5 2.5L22 8l-2.5 1.5L18 12l-1.5-2.5L14 8l2.5-1.5z" />
  </svg>
)

export const IconFilter = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M4 5h16M4 12h16M4 19h16" />
    <path d="M9 3v4M16 10v4M7 17v4" />
  </svg>
)

export const IconCrop = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M6 2v16h16M2 6h16v16" />
  </svg>
)

export const IconRotate = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M3 12a9 9 0 1 1 3 6.7" />
    <path d="M3 5v7h7" />
  </svg>
)

export const IconDescription = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M4 5h16M4 10h16M4 15h11M4 20h7" />
  </svg>
)

// Deliberately not another circular arrow — Rotate already owns that shape.
// A stack rewinding to a marked original reads differently at 23px.
export const IconRevert = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M3 6h11M3 12h11M3 18h11" />
    <path d="M21 4v16" />
    <path d="M21 12l-4-4M21 12l-4 4" />
  </svg>
)

export const IconSettings = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M3 7h11M18 7h3M3 17h4M11 17h10" />
    <path d="M14 4v6M7 14v6" />
  </svg>
)

export const IconClose = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
)
