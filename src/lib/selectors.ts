// All Google Photos DOM selectors live here.
// Verified from live DOM inspection — session 2.
// When Google breaks them (they will), update here only.

export const SELECTORS = {
  // ── Grid / Selection ──────────────────────────────────────────────────────

  // Detected by the Share button that appears in the multi-select toolbar.
  SELECTION_TOOLBAR: 'button[aria-label="Share"]',

  // Each selected photo tile in the grid (uses role=checkbox, NOT aria-selected).
  SELECTED_PHOTO: '[role="checkbox"][aria-checked="true"]',

  // Attribute on the photo tile <a> containing the photo URL.
  PHOTO_LINK_ATTR: 'href',

  // ── Photo detail toolbar ───────────────────────────────────────────────────

  // Edit (pencil/sliders) button — verified from toolbar HTML.
  EDIT_BUTTON: 'button[aria-label="Edit"]',

  // Back arrow on the photo detail page (not the editor X button).
  // This lives in div.rMGHCb and uses an <a> with aria-label="Back to photos & videos".
  BACK_BUTTON: '[aria-label="Back to photos & videos"]',

  // Info ("i") button — opens the info side panel where description lives.
  // Confirmed: the button has aria-label="Open info"; when panel is open the wrapper div gets aria-label="Close info".
  INFO_BUTTON: 'button[aria-label="Open info"]',

  // Description textarea inside the info panel.
  // Note: the outer div has aria-label="Add a description"; the actual <textarea> has aria-label="Description".
  // If text already exists, append after a newline rather than replacing.
  DESCRIPTION_INPUT: 'textarea[aria-label="Description"]',

  // ── Editor panel ──────────────────────────────────────────────────────────

  // The editor sidebar container — useful for waitForElement checks.
  EDITOR_PANEL: '[aria-label="Editor sidebar"]',

  // Editor tabs — all have role="tab".
  SUGGESTIONS_TAB: 'button[aria-label="Suggestions"][role="tab"]',
  CROP_TAB:        'button[aria-label="Crop"][role="tab"]',
  TOOLS_TAB:       'button[aria-label="Tools"][role="tab"]',
  ADJUST_TAB:      'button[aria-label="Adjust"][role="tab"]',
  FILTERS_TAB:     'button[aria-label="Filters"][role="tab"]',
  MARKUP_TAB:      'button[aria-label="Markup"][role="tab"]',

  // ── Suggestions tab ───────────────────────────────────────────────────────

  // Enhance toggle in the Suggestions tab (role=button, aria-label="Enhance").
  ENHANCE_BUTTON: '[role="button"][aria-label="Enhance"]',

  // Other suggestion presets (Dynamic, Vivid, Luminous, Radiant, Ember, Airy, Afterglow, Stormy).
  SUGGESTION_OPTION: '[role="button"][aria-label="%s"].ehj3n',

  // ── Adjust tab ────────────────────────────────────────────────────────────

  // Each slider row wraps a labelled reset button + an <input type="range">.
  // Use: getSliderInput("Brightness") → finds the range input for that label.
  // Stable pattern: .bkS9u contains button[aria-label="<name>"] and input[type="range"].
  SLIDER_ROW:   '.bkS9u',
  SLIDER_RESET: 'button[aria-label="%s"]',  // inside SLIDER_ROW
  SLIDER_INPUT: 'input[type="range"]',       // inside SLIDER_ROW

  // Adjust sliders present (all verified):
  //   HDR effect (0–1), Brightness (-1–1), Contrast (-1–1), White Point (-1–1),
  //   Highlights (-1–1), Shadow (-1–1), Black Point (-1–1), Saturation (-1–1),
  //   Warmth (-1–1), Tint (-1–1), Skin Tone (-1–1), Blue Tone (-1–1),
  //   Pop (0–1), Vignette (0–1)

  // ── Filters tab ───────────────────────────────────────────────────────────

  // Individual filter tile (replace %s with filter name).
  // Uses only stable semantic attributes — no generated class names.
  // Filters present: None, Vivid, Playa, Honey, Isla, Desert, Clay, Palma,
  //   Blush, Alpaca, Modena, West, Metro, Reel, Bazaar, Ollie, Onyx, Eiffel, Vogue, Vista
  FILTER_OPTION: '[role="button"][aria-label="%s"]',

  // "None" tile is always first and always visible when the filter panel is open.
  // Used as a stable "panel is open" sentinel — no generated class names.
  ALL_FILTER_OPTIONS: '[role="button"][aria-label="None"]',

  // The currently active/selected filter (aria-pressed="true").
  ACTIVE_FILTER: '[role="button"][aria-pressed="true"]',

  // ── Crop tab ──────────────────────────────────────────────────────────────

  // Aspect ratio buttons inside the Crop tab (aria-label = "Free", "Original", "Square", "16:9", etc.).
  CROP_ASPECT_RATIO: 'button[aria-label="%s"]',

  // "Done" button that appears after selecting a crop ratio — confirms the crop overlay before Save.
  // Aria-label varies: "Done crop" on some builds, plain "Done" on others.
  // cdp-runner.ts tries both.
  CROP_DONE_BUTTON: 'button[aria-label="Done crop"]',

  // ── Save / Done ───────────────────────────────────────────────────────────

  // ⚠️ DO NOT USE for clicking. Google removed the jsname="V67aGc" span, so the first branch
  // matches nothing and `div.T9Ljec button` returns the FIRST button in the footer — a 0×0
  // hidden "Reset", not Save. Save has no stable jsname/aria-label; runner.ts identifies it by
  // visible text ("Save") via findSaveButton(). Kept only as a reference to the footer container.
  SAVE_BUTTON: 'button:has(span[jsname="V67aGc"]), div.T9Ljec button',

  // Editor close/cancel button — the X icon in the editor (aria-label="Close").
  // Closes the editor WITHOUT saving. Different from BACK_BUTTON which is on the photo detail page.
  EDITOR_CLOSE_BUTTON: 'button[aria-label="Close"]',

  // ── Legacy / deprecated stubs (kept for reference, do not use) ────────────
  // CROP_BUTTON:        '[aria-label="Crop & rotate"]',  // tab is now CROP_TAB
  // ROTATE_RIGHT_BUTTON: '[aria-label="Rotate clockwise"]',   // not found in DOM
  // ROTATE_LEFT_BUTTON:  '[aria-label="Rotate counter-clockwise"]', // not found
  // FLIP_BUTTON:         '[aria-label="Flip"]',                    // not found
} as const
