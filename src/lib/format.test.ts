import { describe, expect, it } from "vitest"
import { getActionName } from "./format"
import type { BatchAction, CropRatio } from "./types"

const SQUARE: CropRatio = {
  label: "Square",
  sublabel: "1:1",
  ratio: "1:1",
  width: 1,
  height: 1,
}

describe("getActionName", () => {
  it("falls back to a generic label when no action is set", () => {
    expect(getActionName(null)).toBe("Processing")
  })

  it("names each action type", () => {
    const cases: [BatchAction, string][] = [
      [{ type: "enhance" }, "Enhance"],
      [{ type: "filter", filter: "Vivid" }, "Vivid"],
      [{ type: "crop", ratio: SQUARE }, "Crop Square"],
      [{ type: "rotate", direction: "right" }, "Rotate right"],
      [{ type: "description", text: "hi", mode: "append" }, "Description"],
      [{ type: "revert" }, "Revert"],
    ]

    for (const [action, expected] of cases) {
      expect(getActionName(action)).toBe(expected)
    }
  })

  it("never returns an empty label for any action", () => {
    // The progress widget renders this directly; an empty string would show a
    // blank status line rather than an obviously-wrong one.
    const actions: BatchAction[] = [
      { type: "enhance" },
      { type: "filter", filter: "Playa" },
      { type: "crop", ratio: SQUARE },
      { type: "rotate", direction: "flip" },
      { type: "description", text: "", mode: "replace" },
      { type: "revert" },
    ]

    for (const action of actions) {
      expect(getActionName(action).trim().length).toBeGreaterThan(0)
    }
  })
})
