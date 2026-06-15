# SELECTORS.md

Google Photos DOM selectors verified from live HTML inspection — Session 2.

---

## How to verify / re-verify

1. Open https://photos.google.com in Chrome
2. Open DevTools → Elements or Console
3. Paste: `document.querySelector('<selector>')` — should return a non-null element

---

## Grid / Selection

| Name | Selector | Verified | Notes |
|------|----------|----------|-------|
| SELECTION_TOOLBAR | `button[aria-label="Share"]` | ✅ | Share button appears in multi-select toolbar |
| SELECTED_PHOTO | `[role="checkbox"][aria-checked="true"]` | ✅ | Uses role=checkbox, NOT aria-selected |
| PHOTO_LINK_ATTR | `href` | ✅ | Attribute on the `<a>` tile wrapping each photo |

---

## Photo detail toolbar

| Name | Selector | Verified | Notes |
|------|----------|----------|-------|
| EDIT_BUTTON | `button[aria-label="Edit"]` | ✅ | Sliders icon in the top toolbar when a photo is open |
| BACK_BUTTON | `[aria-label="Back to photos & videos"]` | ✅ | Back arrow in `div.rMGHCb`; navigates to grid. Only present on the detail page, not in editor. |
| INFO_BUTTON | `button[aria-label="Open info"]` | ✅ | "i in circle" icon — must click this first before description field is visible. When panel is already open the wrapper div has `aria-label="Close info"`. |
| DESCRIPTION_INPUT | `textarea[aria-label="Description"]` | ✅ | The `<textarea>` inside the info panel. The outer div has `aria-label="Add a description"` — use the textarea selector, not the div. If text already exists, insert after `\n`. No save button needed; auto-saves on blur. |

---

## Editor panel — structure

| Name | Selector | Verified | Notes |
|------|----------|----------|-------|
| EDITOR_PANEL | `[aria-label="Editor sidebar"]` | ✅ | The right-side editor sidebar container |

### Tabs (all have `role="tab"`)

| Tab | Selector |
|-----|----------|
| Suggestions | `button[aria-label="Suggestions"][role="tab"]` |
| Crop | `button[aria-label="Crop"][role="tab"]` |
| Tools | `button[aria-label="Tools"][role="tab"]` |
| Adjust | `button[aria-label="Adjust"][role="tab"]` |
| Filters | `button[aria-label="Filters"][role="tab"]` |
| Markup | `button[aria-label="Markup"][role="tab"]` |

---

## Suggestions tab

| Element | Selector | Notes |
|---------|----------|-------|
| Enhance | `[role="button"][aria-label="Enhance"]` | Toggle; aria-pressed="false"→"true" when active |
| Suggestion preset | `[role="button"][aria-label="<name>"].ehj3n` | .ehj3n distinguishes from filter tiles |

Presets available: Dynamic, Vivid, Luminous, Radiant, Ember, Airy, Afterglow, Stormy

---

## Adjust tab

Each slider lives in a `.bkS9u` container that holds:
- A reset `button[aria-label="<name>"]` (clicking resets the slider)
- A `input[type="range"]` with `aria-labelledby` pointing to the label

**Finding a slider programmatically:**
```js
// Find the row by label, then get the range input inside it
function getSliderInput(label) {
  const row = [...document.querySelectorAll('.bkS9u')]
    .find(r => r.querySelector(`button[aria-label="${label}"]`))
  return row?.querySelector('input[type="range"]') ?? null
}
```

### Sliders (all verified in DOM)

| Slider name | Min | Max | Notes |
|-------------|-----|-----|-------|
| HDR effect | 0 | 1 | |
| Brightness | -1 | 1 | |
| Contrast | -1 | 1 | |
| White Point | -1 | 1 | |
| Highlights | -1 | 1 | |
| Shadow | -1 | 1 | |
| Black Point | -1 | 1 | |
| Saturation | -1 | 1 | |
| Warmth | -1 | 1 | |
| Tint | -1 | 1 | |
| Skin Tone | -1 | 1 | |
| Blue Tone | -1 | 1 | |
| Pop | 0 | 1 | |
| Vignette | 0 | 1 | |

**Setting a slider value:**
```js
const input = getSliderInput('Brightness')
const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
  window.HTMLInputElement.prototype, 'value'
).set
nativeInputValueSetter.call(input, '0.5')
input.dispatchEvent(new Event('input', { bubbles: true }))
input.dispatchEvent(new Event('change', { bubbles: true }))
```

---

## Filters tab

Filter tiles: `[role="button"][aria-label="<name>"].pgQ1pf`
(`.pgQ1pf` class distinguishes filter tiles from suggestion presets that share the same aria-label "Vivid")

### Filters available

None, Vivid, Playa, Honey, Isla, Desert, Clay, Palma, Blush, Alpaca, Modena, West, Metro, Reel, Bazaar, Ollie, Onyx, Eiffel, Vogue, Vista

---

## Crop tab

| Element | Selector | Notes |
|---------|----------|-------|
| Aspect ratio button | `button[aria-label="<ratio>"]` | ratio = "Free", "Original", "16:9", "9:16", "5:4", "4:5", "4:3", "3:4", "3:2", "2:3", "Square" |

---

## Markup tab

| Element | Selector | Notes |
|---------|----------|-------|
| Pen tool | `[role="button"][aria-label="Pen"]` | |
| Highlighter tool | `[role="button"][aria-label="Highlighter"]` | |
| Color button | `button[aria-label="<color>"]` | Black, Red, Yellow, Green, Cyan, Purple, White |
| Undo | `button[aria-label="Undo"]` | |
| Redo | `button[aria-label="Redo"]` | |
| Clear | Button containing text "Clear" | `jsname="YGCwIc"` |

---

## Revert to original

Google Photos stores each photo's original separately from its saved edits. When a
photo **has saved edits**, the editor's top toolbar shows a single **Revert** button
that restores the original in one click — there is no per-edit undo to replay.

| Element | Selector | Verified | Notes |
|---------|----------|----------|-------|
| Revert button | `button`/`[role="button"]` with text or `aria-label` === `"Revert"` | ✅ | Top toolbar, left of Save (observed ~x:1054, y:32 on a wide window). **Absent when the photo has no saved edits** — that absence is how we detect "nothing to revert" and skip the photo. |

**Confirmed flow (June 2026):** clicking Revert does NOT commit on its own and does NOT
pop a confirmation dialog — it puts the editor into a pending-changes state and the
normal **Save** button appears. The runner then commits via the same `saveEdit` path
used by every other edit. (The implementation also defensively handles two paths we did
NOT observe: an immediate commit, and a confirmation dialog with a "Revert" confirm
button — see the `revert` branch in `applyEditorAction`.)

```
revert: found Revert at (1054,32) — clicking
revert: post-click visible buttons: [...]
revert: Save button present after revert — committing via saveEdit
save: found Save target via footer → save: committed
```

---

## Save / Done

| Selector | Notes |
|----------|-------|
| `SAVE_BUTTON` | `div.T9Ljec button` ✅ — confirmed from live HTML. The button text is "Save" (span with `jsname="V67aGc"`). Clicking redirects from `.../photo/<id>/edit` → `.../photo/<id>`. Wait for URL to drop `/edit` to confirm save completed. |
| `EDITOR_CLOSE_BUTTON` | `button[aria-label="Close"]` ✅ — the X icon in the editor. Closes WITHOUT saving. Distinct from `BACK_BUTTON` which only appears on the photo detail page. |

---

## Page-flow notes (critical for the batch runner)

```
Grid (multi-select) → click Edit → /photo/<id>/edit  (editor opens)
  ↳ apply filter / adjust
  ↳ click SAVE_BUTTON → redirects to /photo/<id>  (no /edit)
  ↳ click BACK_BUTTON → back to grid

For revert (restore original):
  Grid (multi-select) → click Edit → /photo/<id>/edit  (editor opens)
  ↳ find the "Revert" button — if absent, photo has no edits → skip (counts as done, no error)
  ↳ click Revert → Save button appears
  ↳ click SAVE_BUTTON → redirects to /photo/<id>  (original restored)

For description only (no editor involved):
  /photo/<id> → click INFO_BUTTON → info panel opens
  ↳ click / focus DESCRIPTION_INPUT (textarea[aria-label="Description"])
  ↳ if textarea.value is non-empty, append "\n" + newText
  ↳ dispatch input + change events → auto-saves on blur (no Save button)
  ↳ click BACK_BUTTON → back to grid
```

**URL patterns to detect page state:**
- Grid: `https://photos.google.com/` or `/u/0/` (no `/photo/`)
- Photo detail: `/photo/<id>` (no trailing `/edit`)
- Editor: `/photo/<id>/edit`

---

## Broken / stubs removed

These were in the original stub but were NOT found in the live DOM:

- `[aria-label="Crop & rotate"]` → editor has a **Crop tab**, not a toolbar button
- `[aria-label="Rotate clockwise"]` → not found; crop tool may use drag handles
- `[aria-label="Rotate counter-clockwise"]` → same
- `[aria-label="Flip"]` → same
- `[aria-label="Auto"]` → the real Enhance button is `[aria-label="Enhance"]`
