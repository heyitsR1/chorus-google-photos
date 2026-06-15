import type { BatchAction } from "./types"

export function getActionName(action: BatchAction | null): string {
  if (!action) return "Processing"
  switch (action.type) {
    case "enhance": return "Enhance"
    case "filter": return action.filter
    case "crop": return `Crop ${action.ratio.label}`
    case "rotate": return `Rotate ${action.direction}`
    case "description": return "Description"
    case "revert": return "Revert"
  }
}
