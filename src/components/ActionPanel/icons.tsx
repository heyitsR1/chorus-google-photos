import React from "react"

// Deliberately chunky, square-capped strokes — not Material's thin round ones.
const s = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.25,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
}

// A big four-point spark with a small one trailing it — reads as "enhance"
// at 23px far better than a plus sign with a dot next to it.
export const IconEnhance = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M10 2.5l2.2 5.3 5.3 2.2-5.3 2.2-2.2 5.3-2.2-5.3L2.5 10l5.3-2.2z" />
    <path d="M18 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" />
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
// An arrow travelling back to a hard stop line reads as "undo to original"
// and stays legible at 23px.
export const IconRevert = () => (
  <svg viewBox="0 0 24 24" {...s}>
    <path d="M3 4v16" />
    <path d="M21 12H7" />
    <path d="M12 7l-5 5 5 5" />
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
