import { SELECTORS } from "./selectors"
import { type BatchJob, writeJob, clearJob, writeCompletion } from "./batchJob"
import type { BatchAction } from "./types"
import {
  cdpClick, cdpSend, cdpEval, cdpNavigate, cdpWaitForUrl, cdpWaitForElement,
} from "./cdp"
import { trace, traceReset } from "./trace"

export interface CdpCancelSignal {
  cancelled: boolean
  paused: boolean
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function extractPhotoId(url: string): string {
  return url.match(/\/photo\/([^/?#]+)/)?.[1] ?? ""
}

// JS expression evaluating to the first VISIBLE element matching `selector`.
// Some aria-labels are shared between hidden and visible panels (e.g. "Vivid"
// exists as both a Suggestions preset and a Filters tile) — querySelector would
// return the first in DOM order, often the hidden duplicate. We want the
// on-screen element so reads/clicks land on the tile the user actually sees.
function visibleMatchExpr(selector: string): string {
  return `Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(el => el.getBoundingClientRect().width > 0)`
}

// Wait until `selector` is visible (width > 0) continuously for `stableMs`.
// Filter-tile preview thumbnails render lazily (a WASM pass per tile); under
// batch load the tiles remount and flicker at width 0, so a click fired the
// instant the panel opens lands on a 0-px element and never registers. We wait
// for the tile to settle first. Returns true if it stabilised, false on timeout
// (caller proceeds anyway — the downstream click loop will report if it can't).
async function waitForStableVisible(
  tabId: number,
  selector: string,
  stableMs = 700,
  timeout = 15000
): Promise<boolean> {
  const deadline = Date.now() + timeout
  let visibleSince = 0
  while (Date.now() < deadline) {
    const w = await cdpEval<number>(
      tabId,
      `(${visibleMatchExpr(selector)}?.getBoundingClientRect().width) || 0`
    )
    if (w > 0) {
      if (!visibleSince) visibleSince = Date.now()
      if (Date.now() - visibleSince >= stableMs) return true
    } else {
      visibleSince = 0
    }
    await sleep(150)
  }
  return false
}

// ── Editor action helpers ────────────────────────────────────────────────────

async function cdpClickSelector(tabId: number, selector: string, timeout?: number) {
  const pt = await cdpWaitForElement(tabId, selector, timeout)
  await cdpClick(tabId, pt.x, pt.y)
  return pt
}

// Poll aria-pressed on selector, re-clicking every 1.5s until it flips.
// Sends mouseMoved before each press so hover-state-dependent handlers activate.
// Returns the number of clicks it took to confirm — 0 means the element was
// ALREADY aria-pressed when we arrived (e.g. a filter the photo already has).
async function waitForAriaPressedTrue(
  tabId: number,
  selector: string,
  timeout = 8000
): Promise<number> {
  const deadline = Date.now() + timeout
  let lastClick = 0
  let clicks = 0
  let foundCount = 0
  while (Date.now() < deadline) {
    const pressed = await cdpEval<boolean>(
      tabId,
      `(${visibleMatchExpr(selector)}?.getAttribute("aria-pressed") === "true")`
    )
    if (pressed) return clicks
    if (Date.now() - lastClick > 1500) {
      const pt = await cdpWaitForElement(tabId, selector, 3000).catch(() => null)
      if (pt) {
        foundCount++
        await cdpSend(tabId, "Input.dispatchMouseEvent", { x: pt.x, y: pt.y, type: "mouseMoved", button: "none", modifiers: 0 })
        await cdpClick(tabId, pt.x, pt.y)
        clicks++
      }
      lastClick = Date.now()
    }
    await sleep(200)
  }
  throw new Error(`aria-pressed never flipped to true for: ${selector} (visible+clicked ${clicks}/${foundCount} attempts)`)
}

// Open the photo editor and wait until it is actually usable.
//
// We detect "editor open" by the editor UI appearing (the tab/toggle we're about
// to use), NOT by the URL — Google's editor URL form is not reliably ".../edit",
// so a string match can wait forever even though the editor is open. A single
// CDP click also sometimes fails to register, so we re-click Edit periodically
// (same reason saveEdit retries the Save click).
async function openEditor(tabId: number, readySel: string, timeout = 24000): Promise<void> {
  const deadline = Date.now() + timeout
  let lastClick = 0
  while (Date.now() < deadline) {
    const ready = await cdpEval<boolean>(
      tabId,
      `(function(){const el=document.querySelector(${JSON.stringify(readySel)});return !!el && el.getBoundingClientRect().width>0;})()`
    )
    if (ready) return
    if (Date.now() - lastClick > 4000) {
      const pt = await cdpWaitForElement(tabId, SELECTORS.EDIT_BUTTON, 3000).catch(() => null)
      if (pt) { await cdpClick(tabId, pt.x, pt.y); await trace("clicked Edit") }
      lastClick = Date.now()
    }
    await sleep(300)
  }
  const url = await cdpEval<string>(tabId, "location.href").catch(() => "?")
  throw new Error(`editor did not open (readySel=${readySel}) — url=${url}`)
}

// Returns false when no edit was made (filter already applied) — caller skips saveEdit.
async function applyEditorAction(tabId: number, action: BatchAction): Promise<boolean> {
  await trace(`applying action: ${action.type}`)
  if (action.type === "revert") {
    // Google Photos stores the original separately from saved edits. When a photo
    // HAS saved edits, the editor's top toolbar shows a single "Revert" button that
    // restores the original in one click — no per-edit undo needed. When the photo
    // has NO edits, that button is absent: treat as a skip (return false), not an
    // error. CONFIRMED behaviour (June 2026): clicking Revert does NOT auto-commit
    // and does NOT pop a dialog — it leaves the editor in a pending state and the
    // normal Save button appears, so we return true and let saveEdit commit it (the
    // (c) path below). We still defensively handle (a) immediate commit and (b) a
    // confirmation dialog in case Google's UI varies, and trace the toolbar at each
    // step so any future drift is visible in the logs.

    // Locate the VISIBLE "Revert" button by text/aria. Poll briefly: the footer and
    // any prior-edit state restore asynchronously after the editor opens.
    const REVERT_FIND = `
      (function(){
        const vis=(b)=>{const r=b.getBoundingClientRect();return (r.width>0&&r.height>0)?r:null;};
        for (const b of document.querySelectorAll("button,[role='button']")) {
          const t=(b.textContent||"").trim(), a=(b.getAttribute("aria-label")||"").trim();
          if (t==="Revert"||a==="Revert") { const r=vis(b); if (r) return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}; }
        }
        return null;
      })()
    `
    let revertPt: { x: number; y: number } | null = null
    const findDeadline = Date.now() + 4000
    while (Date.now() < findDeadline) {
      revertPt = await cdpEval<{ x: number; y: number } | null>(tabId, REVERT_FIND)
      if (revertPt) break
      await sleep(300)
    }
    if (!revertPt) {
      const dump = await cdpEval<unknown[]>(tabId, SAVE_DEBUG).catch(() => [])
      await trace(`revert: no Revert button — photo has no saved edits, skipping. visible: ${JSON.stringify(dump)}`)
      return false
    }

    await trace(`revert: found Revert at (${revertPt.x},${revertPt.y}) — clicking`)
    await cdpSend(tabId, "Input.dispatchMouseEvent", { x: revertPt.x, y: revertPt.y, type: "mouseMoved", button: "none", modifiers: 0 })
    await cdpClick(tabId, revertPt.x, revertPt.y)
    await sleep(800)

    const postClick = await cdpEval<unknown[]>(tabId, SAVE_DEBUG).catch(() => [])
    await trace(`revert: post-click visible buttons: ${JSON.stringify(postClick)}`)

    // (b) A confirmation dialog may appear ("Revert to original? …") with a confirm
    // button — usually labelled "Revert". If present, click it.
    const confirmPt = await cdpEval<{ x: number; y: number } | null>(tabId, `
      (function(){
        const dlg=document.querySelector('[role="dialog"],[role="alertdialog"]');
        if(!dlg) return null;
        const vis=(b)=>{const r=b.getBoundingClientRect();return (r.width>0&&r.height>0)?r:null;};
        for (const b of dlg.querySelectorAll("button,[role='button']")) {
          const t=(b.textContent||"").trim(), a=(b.getAttribute("aria-label")||"").trim();
          if (/^revert/i.test(t)||/^revert/i.test(a)) { const r=vis(b); if(r) return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}; }
        }
        return null;
      })()
    `).catch(() => null)
    if (confirmPt) {
      await trace(`revert: confirmation dialog found — clicking confirm at (${confirmPt.x},${confirmPt.y})`)
      await cdpSend(tabId, "Input.dispatchMouseEvent", { x: confirmPt.x, y: confirmPt.y, type: "mouseMoved", button: "none", modifiers: 0 })
      await cdpClick(tabId, confirmPt.x, confirmPt.y)
      await sleep(800)
    }

    // Wait for commit. (a) editor closes (Edit button reappears) → done, no save.
    // (c) a Save button is now present → return true so saveEdit commits it.
    const commitDeadline = Date.now() + 8000
    while (Date.now() < commitDeadline) {
      const closed = await cdpEval<boolean>(
        tabId,
        `Array.from(document.querySelectorAll('button[aria-label="Edit"]')).some(b=>b.getBoundingClientRect().width>0)`
      ).catch(() => false)
      if (closed) { await trace("revert: editor closed — revert committed"); return false }
      const savePt = await cdpEval<{ x: number; y: number } | null>(tabId, SAVE_FIND).catch(() => null)
      if (savePt) { await trace("revert: Save button present after revert — committing via saveEdit"); return true }
      await sleep(400)
    }
    const finalDump = await cdpEval<unknown[]>(tabId, SAVE_DEBUG).catch(() => [])
    await trace(`revert: commit state unclear after click — visible: ${JSON.stringify(finalDump)}`)
    return false
  }
  if (action.type === "enhance") {
    const sel = SELECTORS.ENHANCE_BUTTON
    const alreadyOn = await cdpEval<boolean>(
      tabId,
      `document.querySelector(${JSON.stringify(sel)})?.getAttribute("aria-pressed") === "true"`
    )
    if (!alreadyOn) {
      await cdpClickSelector(tabId, sel)
      await waitForAriaPressedTrue(tabId, sel)
    }

  } else if (action.type === "filter") {
    // Check if filter panel is already open (e.g. editor persisted state)
    let panelOpen = await cdpEval<boolean>(
      tabId,
      `(function(){const el=document.querySelector('[role="button"][aria-label="None"]');return !!el&&el.getBoundingClientRect().width>0})()`
    )
    await trace(`filter: panel ${panelOpen ? "already open" : "needs click"}`)
    if (!panelOpen) {
      // DOM click first (reliable even mid-animation) — same pattern as crop tab
      await cdpEval(tabId, `(function(){const t=document.querySelector('button[aria-label="Filters"][role="tab"]');t&&t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))})()`)
      await sleep(600)
      panelOpen = await cdpEval<boolean>(
        tabId,
        `(function(){const el=document.querySelector('[role="button"][aria-label="None"]');return !!el&&el.getBoundingClientRect().width>0})()`
      )
      if (!panelOpen) {
        await trace("filter: DOM click didn't open panel, trying coordinate click")
        const tabPt = await cdpWaitForElement(tabId, SELECTORS.FILTERS_TAB, 5000).catch(() => null)
        if (tabPt) {
          await cdpSend(tabId, "Input.dispatchMouseEvent", { x: tabPt.x, y: tabPt.y, type: "mouseMoved", button: "none", modifiers: 0 })
          await cdpClick(tabId, tabPt.x, tabPt.y)
        }
      }
    }
    // Wait for actual tile presence rather than a fixed sleep
    await cdpWaitForElement(tabId, SELECTORS.ALL_FILTER_OPTIONS, 8000)
    await trace("filter: panel ready")
    const tileSel = SELECTORS.FILTER_OPTION.replace("%s", action.filter)

    // Wait for the TARGET tile to render and hold still — under batch load the
    // lazy filter thumbnails flicker at width 0, so clicking too early misses.
    const stable = await waitForStableVisible(tabId, tileSel, 700, 15000)
    await trace(`filter: ${action.filter} tile ${stable ? "stable" : "NOT stable (proceeding)"}`)

    // If this filter is already active, nothing to do — skip save to avoid hanging.
    // The editor restores a photo's EXISTING filter asynchronously: reading
    // aria-pressed once can miss a pre-applied filter that hasn't rendered yet,
    // causing us to re-click it (a net no-op Google won't let us save). Poll
    // briefly so a slow restore is still detected as "already active".
    const restoreDeadline = Date.now() + 2500
    let alreadyActive = false
    while (Date.now() < restoreDeadline) {
      alreadyActive = await cdpEval<boolean>(
        tabId,
        `${visibleMatchExpr(tileSel)}?.getAttribute("aria-pressed") === "true"`
      )
      if (alreadyActive) break
      await sleep(200)
    }
    if (alreadyActive) {
      await trace(`filter: ${action.filter} already active — skipping`)
      return false
    }

    // Scroll tile into view — tiles low in the list (e.g. Onyx at position 17) are
    // below the fold of the filter panel; clicking off-screen coordinates is a no-op.
    await cdpEval(tabId, `${visibleMatchExpr(tileSel)}?.scrollIntoView({block: 'nearest', inline: 'nearest'})`)
    await sleep(200)
    // Cold-start: on the first photo the filter list remounts while WASM applies
    // the filter from the freshly-decoded image, so the tile briefly vanishes and
    // aria-pressed can take >10s to settle. Allow generous time + keep retrying.
    const filterClicks = await waitForAriaPressedTrue(tabId, tileSel, 25000)
    const confirmUrl = await cdpEval<string>(tabId, "location.href").catch(() => "?")
    await trace(`filter: ${action.filter} confirmed (clicks=${filterClicks}, url=${confirmUrl})`)
    // 0 clicks = the photo already had this filter (tile was pre-pressed). Nothing
    // changed, so there's nothing to save — skip save and count as done.
    if (filterClicks === 0) {
      await trace(`filter: ${action.filter} already applied — nothing to save`)
      return false
    }

  } else if (action.type === "crop") {
    const cropPanelSel = 'button[aria-label="Free"], button[aria-label="Original"], button[aria-label="Square"], button[aria-label="16:9"]'
    // Google Photos persists the last active editor tab — if Crop is already active,
    // clicking it again collapses the panel. Check first and only click if needed.
    let panelOpen = await cdpEval<boolean>(tabId, `(function(){const el=document.querySelector('button[aria-label="Original"]');return !!el&&el.getBoundingClientRect().width>0})()`)
    await trace(`crop: Crop tab ${panelOpen ? "already open" : "needs click"}`)
    if (!panelOpen) {
      // Try a DOM click first (reliable even mid-animation), then coordinate fallback
      await cdpEval(tabId, `(function(){const t=document.querySelector('button[aria-label="Crop"][role="tab"]');t&&t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))})()`)
      await sleep(600)
      panelOpen = await cdpEval<boolean>(tabId, `(function(){const el=document.querySelector('button[aria-label="Original"]');return !!el&&el.getBoundingClientRect().width>0})()`)
      if (!panelOpen) {
        await trace("crop: DOM click didn't open panel, trying coordinate click")
        await cdpClickSelector(tabId, SELECTORS.CROP_TAB)
      }
    }
    await cdpWaitForElement(tabId, cropPanelSel, 8000)
    await trace("crop: panel ready")
    const label = action.ratio.label === "1:1" ? "Square" : action.ratio.label
    const ratioSel = SELECTORS.CROP_ASPECT_RATIO.replace("%s", label)
    await trace(`crop: selecting ratio ${label}`)
    // waitForAriaPressedTrue retries the CDP click every 1.5 s until aria-pressed flips —
    // same pattern used by filters. We send mouseMoved before each press so that
    // hover-state-dependent handlers activate (Puppeteer does the same).
    await waitForAriaPressedTrue(tabId, ratioSel, 10000)
    await trace(`crop: ratio ${label} confirmed (aria-pressed=true)`)

  } else if (action.type === "rotate") {
    // Same panel-open guard as crop: if the Crop tab is already active, clicking
    // it again collapses the panel instead of opening it.
    let panelOpen = await cdpEval<boolean>(tabId, `(function(){const el=document.querySelector('button[aria-label="Original"]');return !!el&&el.getBoundingClientRect().width>0})()`)
    await trace(`rotate: Crop tab ${panelOpen ? "already open" : "needs click"}`)
    if (!panelOpen) {
      await cdpEval(tabId, `(function(){const t=document.querySelector('button[aria-label="Crop"][role="tab"]');t&&t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))})()`)
      await sleep(600)
      panelOpen = await cdpEval<boolean>(tabId, `(function(){const el=document.querySelector('button[aria-label="Original"]');return !!el&&el.getBoundingClientRect().width>0})()`)
      if (!panelOpen) {
        await trace("rotate: DOM click didn't open panel, trying coordinate click")
        await cdpClickSelector(tabId, SELECTORS.CROP_TAB)
      }
    }
    // Wait for the aspect-ratio row to confirm the panel is fully rendered
    await cdpWaitForElement(tabId, 'button[aria-label="Free"], button[aria-label="Original"]', 8000)
    await trace("rotate: crop panel ready")

    // Dump every visible button/role=button in the panel — critical for learning
    // the actual aria-labels Google uses (they've changed before and aren't in spec).
    const visibleBtns = await cdpEval<string[]>(tabId,
      `Array.from(document.querySelectorAll("button,[role='button']")).filter(b=>b.getBoundingClientRect().width>0).map(b=>b.getAttribute("aria-label")||b.textContent?.trim()||"").filter(Boolean)`
    )
    await trace(`rotate: visible interactive elements: ${JSON.stringify(visibleBtns)}`)

    // Google Photos only has one "Rotate" button and it rotates LEFT
    // (counter-clockwise) 90° per click.
    // left  = 1 × CCW = 90° CCW
    // flip  = 2 × CCW = 180°
    // right = 3 × CCW = 90° CW
    const ROTATE_LABELS = ["Rotate", "Rotate left", "Rotate counter-clockwise", "Rotate image counter-clockwise"]
    const clicks = action.direction === "right" ? 3 : action.direction === "flip" ? 2 : 1
    await trace(`rotate: direction="${action.direction}" → ${clicks}× rotate, trying labels: ${JSON.stringify(ROTATE_LABELS)}`)

    let foundSel: string | null = null
    for (const lbl of ROTATE_LABELS) {
      const sel = `button[aria-label="${lbl}"], [role="button"][aria-label="${lbl}"]`
      const pt = await cdpWaitForElement(tabId, sel, 1500).catch(() => null)
      if (pt) { foundSel = sel; break }
    }

    if (!foundSel) {
      throw new Error(`Rotate button not found for direction="${action.direction}". Tried: ${JSON.stringify(ROTATE_LABELS)}. Visible: ${JSON.stringify(visibleBtns)}`)
    }

    await trace(`rotate: found button — need ${clicks} rotation(s)`)

    // Click N times with mouseMoved before each press and a settle delay between.
    // Rotate has no aria-pressed and the "Revert" signal is unreliable (the button
    // stays labelled "Reset" throughout; no "Revert" ever appears). Save IS visible
    // in the crop panel even before an edit — just click and return; saveEdit will
    // find Save, click it, and confirm via the editor closing.
    for (let i = 0; i < clicks; i++) {
      const pt = await cdpWaitForElement(tabId, foundSel, 3000)
      await cdpSend(tabId, "Input.dispatchMouseEvent", { x: pt.x, y: pt.y, type: "mouseMoved", button: "none", modifiers: 0 })
      await cdpClick(tabId, pt.x, pt.y)
      if (i < clicks - 1) await sleep(600)
    }
    await sleep(500)
    await trace(`rotate: done (direction=${action.direction}, clicks=${clicks})`)

  } else if (action.type === "description") {
    const panelOpen = await cdpEval<boolean>(
      tabId, `!!document.querySelector('[aria-label="Close info"]')`
    )
    if (!panelOpen) await cdpClickSelector(tabId, SELECTORS.INFO_BUTTON)

    const setText = `
      (function() {
        const ta = document.querySelector('textarea[aria-label="Description"]');
        if (!ta) return false;
        const existing = ta.value;
        const next = ${JSON.stringify(action.mode === "append" ? "APPEND" : "replace")} === "APPEND" && existing.trim()
          ? existing + "\\n" + ${JSON.stringify(action.text)}
          : ${JSON.stringify(action.text)};
        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        setter?.call(ta, next);
        ta.dispatchEvent(new Event("input", { bubbles: true }));
        ta.dispatchEvent(new Event("change", { bubbles: true }));
        ta.blur();
        return true;
      })()
    `
    const ok = await cdpEval<boolean>(tabId, setText)
    if (!ok) throw new Error("Description textarea not found")
    await sleep(800)
    return false // description uses auto-save, no Save button needed
  }
  return true
}

// ── Save ─────────────────────────────────────────────────────────────────────

const SAVE_FIND = `
  (function() {
    const vis = (b) => { const r = b.getBoundingClientRect(); return (r.width > 0 && r.height > 0) ? r : null; };
    const btns = Array.from(document.querySelectorAll("button, [role='button']"));
    const SAVE_TEXTS = ["Save", "Save copy", "Save a copy"];
    const matches = (s) => s && SAVE_TEXTS.some(t => s === t || s.startsWith(t));
    const pt = (r, how) => ({ x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2), how });

    // 0) The footer Save button, identified STRUCTURALLY. div.T9Ljec holds a hidden
    //    0x0 "Reset" AND the real Save — a <button> wrapping <span jsname="V67aGc">Save</span>.
    //    Targeting that marker means we never depend on top-bar geometry or the label,
    //    both of which reflow with window width. Pick the VISIBLE button (skip the Reset).
    const footer = document.querySelector("div.T9Ljec");
    if (footer) {
      for (const b of footer.querySelectorAll("button")) {
        const isSave = b.querySelector('span[jsname="V67aGc"]') || matches((b.textContent || "").trim());
        const r = vis(b);
        if (isSave && r) return pt(r, "footer");
      }
    }

    // 1) Explicit Save by text/aria — works for filter/enhance/adjust edits where
    //    the editor footer shows a labelled "Save"/"Save copy" button.
    for (const b of btns) {
      if (!matches(b.textContent?.trim()) && !matches(b.getAttribute("aria-label")?.trim())) continue;
      const r = vis(b);
      if (r) return pt(r, "text");
    }

    // 2) Last-resort fallback for CROP-TAB edits where Google drops the Save label,
    //    leaving an unlabelled icon button to the RIGHT of "Revert". Anchor off Revert
    //    and take the nearest same-row button to its right, skipping known nav icons.
    //    CRITICAL: never pick an aria-expanded element — that's a menu/overflow toggle
    //    (it opens a dropdown, never commits). Clicking it was the bug that made rotate
    //    "click Save" 3× and save nothing.
    let revert = null;
    for (const b of btns) {
      const t = (b.textContent || "").trim(), a = (b.getAttribute("aria-label") || "").trim();
      if (t === "Revert" || a === "Revert") { const r = vis(b); if (r) { revert = r; break; } }
    }
    if (revert) {
      const EXCLUDE = ["Create and add photos", "Help & Feedback", "Google apps", "Google Account", "Close"];
      let best = null;
      for (const b of btns) {
        if (b.getAttribute("aria-expanded") !== null) continue;    // skip menu/overflow toggles
        const a = (b.getAttribute("aria-label") || "").trim();
        if (EXCLUDE.some(e => a.startsWith(e))) continue;
        const r = vis(b);
        if (!r) continue;
        if (Math.abs(r.top - revert.top) > 12) continue;          // same row as Revert
        if (r.left <= revert.left + revert.width - 1) continue;    // strictly to its right
        if (!best || r.left < best.left) best = r;                 // nearest one
      }
      if (best) return pt(best, "rightOfRevert");
    }
    return null;
  })()
`

// Diagnostic: dump EVERY visible button with the attributes that let us identify
// the real save control — text, aria-label, jsname, first class, disabled state,
// and viewport position. The old "save-ish only" filter returned [] whenever the
// save button was relabeled or icon-only, telling us nothing. Dumping all visible
// buttons (sorted top-to-bottom) shows the actual footer/top-bar so we can see
// what Save became after a crop-tab edit instead of guessing.
const SAVE_DEBUG = `
  Array.from(document.querySelectorAll("button, [role='button']"))
    .map(b => { const r = b.getBoundingClientRect(); return { text: (b.textContent||"").trim().slice(0,24), aria: b.getAttribute("aria-label"), jsname: b.getAttribute("jsname"), cls: (b.className||"").toString().split(" ")[0], disabled: b.disabled ?? null, ariaDisabled: b.getAttribute("aria-disabled"), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter(o => o.w > 0 && o.h > 0)
    .sort((a, b) => a.y - b.y)
`

async function waitForSaveButton(tabId: number, timeout = 10000): Promise<{ x: number; y: number; how?: string }> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const pt = await cdpEval<{ x: number; y: number; how?: string } | null>(tabId, SAVE_FIND)
    if (pt) return pt
    await sleep(300)
  }
  throw new Error("Timeout waiting for visible Save button")
}

// Has the save committed? After a successful save the editor closes, so the
// visible "Save" button disappears. That's more reliable than the URL (Google's
// editor URL form is not consistently ".../edit").
async function saveCommitted(tabId: number): Promise<boolean> {
  const pt = await cdpEval<{ x: number; y: number } | null>(tabId, SAVE_FIND)
  return pt === null
}

async function saveEdit(tabId: number): Promise<void> {
  const MAX_RETRIES = 3
  const PRE_SAVE_SETTLE_MS = 3500

  await sleep(PRE_SAVE_SETTLE_MS) // let WASM finish processing the edit

  const url = await cdpEval<string>(tabId, "location.href").catch(() => "?")
  await trace(`save: editor url=${url}`)

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    await trace(`save: clicking Save (attempt ${attempt})`)
    let pt: { x: number; y: number; how?: string } | null = null
    try {
      pt = await waitForSaveButton(tabId)
      await trace(`save: found Save target via ${pt.how} at (${pt.x},${pt.y})`)
      // If we still had to fall back to the geometric heuristic, the structural
      // footer lookup failed — dump the full visible toolbar once so we can see the
      // wide-layout Save in the real CDP window (manual narrow windows differ).
      if (attempt === 1 && pt.how === "rightOfRevert") {
        const saveDebug = await cdpEval<unknown[]>(tabId, SAVE_DEBUG).catch(() => [])
        await trace(`save: WARN fell back to rightOfRevert — visible buttons: ${JSON.stringify(saveDebug)}`)
      }
    } catch {
      // No Save button found this attempt. Figure out which state we're in.
      //
      // If the editor has collapsed back to the photo viewer (its "Edit" button
      // is visible again), Google decided there was no net change to save — e.g.
      // we re-applied a filter the photo already had. That's a genuine no-op
      // success, not a failure — count it as done.
      const editorClosed = await cdpEval<boolean>(
        tabId,
        `Array.from(document.querySelectorAll('button[aria-label="Edit"]')).some(b=>b.getBoundingClientRect().width>0)`
      ).catch(() => false)
      if (editorClosed) { await trace("save: editor closed — no net change, done"); return }
      // Editor still open but no Save button yet. A visible Revert/Reset means
      // there ARE pending changes (we just rotated/cropped) — the Save button has
      // simply not rendered yet (WASM still processing). This is NOT "already
      // saved": returning here would silently drop the edit. Retry instead.
      const visible = await cdpEval<string[]>(
        tabId,
        `Array.from(document.querySelectorAll("button,[role='button']")).filter(b=>b.getBoundingClientRect().width>0).map(b=>(b.textContent||"").trim()||b.getAttribute("aria-label")).filter(Boolean).slice(0,40)`
      ).catch(() => [])
      const saveDebug = await cdpEval<unknown[]>(tabId, SAVE_DEBUG).catch(() => [])
      await trace(`save: no Save button yet (attempt ${attempt}) — save-ish buttons: ${JSON.stringify(saveDebug)} | visible: ${JSON.stringify(visible)}`)
      if (attempt === MAX_RETRIES) {
        throw new Error(`Save button never appeared though an edit is pending. Save-ish: ${JSON.stringify(saveDebug)}`)
      }
      await sleep(2000)
      continue
    }
    // Hover first, then click — same pattern as every working click in the crop/
    // rotate/filter paths. A bare cdpClick (no mouseMoved) silently fails to
    // register on Google's hover-state-dependent buttons; the Save icon next to
    // Revert is one of them, which is why 3 raw clicks committed nothing.
    await cdpSend(tabId, "Input.dispatchMouseEvent", { x: pt.x, y: pt.y, type: "mouseMoved", button: "none", modifiers: 0 })
    await cdpClick(tabId, pt.x, pt.y)
    // Poll for commit: Save button gone OR URL left the editor.
    const deadline = Date.now() + 6000
    while (Date.now() < deadline) {
      if (await saveCommitted(tabId)) { await trace("save: committed"); return }
      await sleep(300)
    }
    if (attempt === MAX_RETRIES) {
      // Conclusively identify what we clicked — dump the element at the click
      // point and its ancestors so we stop guessing what the Save control is.
      const elDump = await cdpEval<string>(
        tabId,
        `(function(){const el=document.elementFromPoint(${pt.x},${pt.y});if(!el)return"none";const b=el.closest("button,[role=button]")||el;return JSON.stringify({tag:b.tagName,aria:b.getAttribute("aria-label"),role:b.getAttribute("role"),jsname:b.getAttribute("jsname"),title:b.getAttribute("title"),cls:b.className?.toString?.().slice(0,60),html:b.outerHTML.slice(0,300)})})()`
      ).catch((e) => `dump failed: ${e}`)
      await trace(`save: click target at (${pt.x},${pt.y}) = ${elDump}`)
      throw new Error(`Save did not commit after ${MAX_RETRIES} attempts`)
    }
    await trace(`save: attempt ${attempt} did not commit — retrying`)
    await sleep(2000)
  }
}

// ── Per-photo flow ────────────────────────────────────────────────────────────

async function processPhoto(tabId: number, url: string, action: BatchAction): Promise<void> {
  const photoId = extractPhotoId(url)

  await trace(`navigating to photo: ${photoId}`)
  await cdpNavigate(tabId, url)
  await trace(`page loaded: ${photoId}`)

  if (action.type === "description") {
    await cdpWaitForElement(tabId, SELECTORS.INFO_BUTTON)
    await applyEditorAction(tabId, action)
    return
  }

  const readySel =
    action.type === "filter" ? SELECTORS.FILTERS_TAB :
    (action.type === "crop" || action.type === "rotate") ? SELECTORS.CROP_TAB :
    SELECTORS.ENHANCE_BUTTON

  await trace("waiting for Edit button…")
  await openEditor(tabId, readySel)
  await trace("editor ready")
  await sleep(500)

  const editMade = await applyEditorAction(tabId, action)
  if (editMade) await saveEdit(tabId)
}

// ── Main batch loop ───────────────────────────────────────────────────────────

export async function cdpRunBatch(
  tabId: number,
  job: BatchJob,
  signal: CdpCancelSignal,
  onProgress: (job: BatchJob) => void
): Promise<{ done: number; skipped: number }> {
  let { index, done, skipped } = job
  const { photoUrls, action, returnUrl } = job

  await traceReset()
  await trace(`batch start: ${photoUrls.length} photo(s), action=${action.type}`)

  const persist = async () => {
    if (signal.cancelled) return
    const next: BatchJob = { ...job, index, done, skipped, attempts: 0 }
    await writeJob(next)
    onProgress(next)
  }

  while (index < photoUrls.length) {
    if (signal.cancelled) break
    while (signal.paused && !signal.cancelled) await sleep(200)
    if (signal.cancelled) break

    const url = photoUrls[index]
    const photoId = extractPhotoId(url)
    await trace(`photo ${index + 1}/${photoUrls.length}: ${photoId}`)

    // Failures here are mostly transient (editor doesn't open, filter panel
    // tears down mid-interaction under batch load) — the same photo succeeds on
    // a retry. Re-attempt a few times before giving up, re-navigating to a clean
    // detail page between tries so we don't inherit broken editor state.
    const MAX_ATTEMPTS = 3
    let succeeded = false
    for (let attempt = 1; attempt <= MAX_ATTEMPTS && !succeeded && !signal.cancelled; attempt++) {
      try {
        await processPhoto(tabId, url, action)
        succeeded = true
      } catch (err) {
        if (attempt < MAX_ATTEMPTS) {
          await trace(`retry ${photoId}: attempt ${attempt} failed (${String(err)}) — retrying`)
          await cdpNavigate(tabId, url).catch(() => undefined)
          await sleep(1500) // let the page/editor settle before retrying
        } else {
          await trace(`SKIPPED ${photoId}: ${String(err)}`)
          await cdpNavigate(tabId, url).catch(() => undefined)
        }
      }
    }
    if (succeeded) done++
    else if (!signal.cancelled) skipped++

    index++
    await persist()
    await sleep(800) // brief settle between photos to ease editor render load
  }

  if (!signal.cancelled) {
    await writeCompletion(done, skipped, photoUrls, action)
    await clearJob()
    if (returnUrl && (await cdpEval<string>(tabId, "location.href")) !== returnUrl) {
      await cdpNavigate(tabId, returnUrl)
    }
  }

  return { done, skipped }
}
