import { describe, expect, it } from "vitest"
import { SELECTORS } from "./selectors"

// These selectors are the extension's entire contract with the Google Photos
// DOM. They can't be tested against the real page here, but they can be held to
// the invariants that make them debuggable when Google ships a UI change:
// every entry is a usable selector string, and the ones the runner interpolates
// into still carry their placeholder.

describe("SELECTORS", () => {
  const entries = Object.entries(SELECTORS)

  it("is non-empty", () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it("has a non-blank string for every key", () => {
    for (const [key, value] of entries) {
      expect(typeof value, `${key} should be a string`).toBe("string")
      expect((value as string).trim(), `${key} should not be blank`).not.toBe("")
    }
  })

  it("keeps the %s placeholder on every templated selector", () => {
    // These are formatted with a label at call time. Losing the placeholder
    // wouldn't throw — it would silently match nothing and skip every photo.
    const TEMPLATED = [
      "SUGGESTION_OPTION",
      "SLIDER_RESET",
      "FILTER_OPTION",
      "CROP_ASPECT_RATIO",
    ] as const

    for (const key of TEMPLATED) {
      expect(SELECTORS[key], `${key} lost its %s placeholder`).toContain("%s")
    }

    // And nothing else grew one, which would mean a call site is passing a raw
    // selector where a formatted one is expected.
    const actual = entries
      .filter(([, value]) => (value as string).includes("%s"))
      .map(([key]) => key)
      .sort()

    expect(actual).toEqual([...TEMPLATED].sort())
  })

  it("has balanced brackets and quotes", () => {
    // Catches the common hand-edit slip — a dropped ] or " — which would make
    // querySelector throw at runtime, mid-batch, rather than at build time.
    for (const [key, value] of entries) {
      const selector = value as string
      const open = (selector.match(/\[/g) ?? []).length
      const close = (selector.match(/\]/g) ?? []).length
      expect(open, `${key} has unbalanced [ ]`).toBe(close)

      const quotes = (selector.match(/"/g) ?? []).length
      expect(quotes % 2, `${key} has an unclosed quote`).toBe(0)
    }
  })
})
