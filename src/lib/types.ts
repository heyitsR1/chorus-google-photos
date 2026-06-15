export type PanelView =
  | "main"
  | "enhance"
  | "filter"
  | "crop"
  | "rotate"
  | "description"
  | "revert"
  | "settings"

export type FilterName =
  | "Vivid" | "Playa" | "Honey" | "Isla" | "Desert"
  | "Clay" | "Palma" | "Blush" | "Alpaca" | "Modena"
  | "West" | "Metro" | "Reel" | "Bazaar" | "Ollie"
  | "Onyx" | "Eiffel" | "Vogue" | "Vista"

export interface CropRatio {
  label: string
  sublabel: string
  ratio: string
  width: number
  height: number
}

export type RotateDirection = "right" | "flip" | "left"

export type BatchAction =
  | { type: "enhance" }
  | { type: "filter"; filter: FilterName }
  | { type: "crop"; ratio: CropRatio }
  | { type: "rotate"; direction: RotateDirection }
  | { type: "description"; text: string; mode: "append" | "replace" }
  | { type: "revert" }

export interface BatchState {
  isRunning: boolean
  isPaused: boolean
  totalPhotos: number
  currentIndex: number
  skipped: number
  action: BatchAction | null
  photoUrls: string[]
}

export interface GooglePhotosState {
  isSelectionMode: boolean
  selectedCount: number
  toolbarNode: Element | null
  photoUrls: string[]
}

