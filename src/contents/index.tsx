import type { PlasmoCSConfig, PlasmoGetStyle } from "plasmo"
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import cssText from "data-text:~/style.css"
import type { BatchAction, BatchState, GooglePhotosState } from "~/lib/types"
import { SELECTORS } from "~/lib/selectors"
import { isOnboardingDone } from "~/lib/storage"
import { type BatchJob, type BatchCompletion, readCompletion, clearCompletion } from "~/lib/batchJob"
import { getActionName } from "~/lib/format"
import { type Theme, getStoredTheme, setStoredTheme, resolveTheme } from "~/lib/theme"
import { ActionPanel } from "~/components/ActionPanel"
import { ProgressWidget } from "~/components/ProgressWidget"
import { DoneCard } from "~/components/DoneCard"
import { OnboardingModal } from "~/components/onboarding/OnboardingModal"

export const config: PlasmoCSConfig = {
  matches: ["https://photos.google.com/*"],
  run_at: "document_idle",
}

export const getStyle: PlasmoGetStyle = () => {
  const style = document.createElement("style")
  style.textContent = cssText
  return style
}

const MOUNT_ID = "bulk-gp-mount"

function getOrCreateMountPoint(shareBtn: Element): Element | null {
  const existing = document.getElementById(MOUNT_ID)
  if (existing) return existing
  const shareContainer = shareBtn.closest("[data-is-tooltip-wrapper]")?.parentElement
  const row = shareContainer?.parentElement
  if (!row) return null
  const mount = document.createElement("div")
  mount.id = MOUNT_ID
  mount.style.display = "contents"
  // Place our button at the left edge of the toolbar action cluster, ahead of
  // share/+/trash/kebab.
  row.insertBefore(mount, row.firstChild)
  return mount
}

const DEFAULT_BATCH: BatchState = {
  isRunning: false,
  isPaused: false,
  totalPhotos: 0,
  currentIndex: 0,
  skipped: 0,
  action: null,
  photoUrls: [],
}

function jobToBatchState(job: BatchJob): BatchState {
  return {
    isRunning: true,
    isPaused: false,
    totalPhotos: job.photoUrls.length,
    currentIndex: job.index,
    skipped: job.skipped,
    action: job.action,
    photoUrls: job.photoUrls,
  }
}

// `bulkBatchJob` lives in chrome.storage.local (async). Each photo triggers a
// full-page reload, and BulkRoot's first render happens BEFORE that async read
// resolves — without a synchronous cache, the island unmounts and remounts on
// every photo (visible flicker). localStorage is synchronous and survives a
// full reload of the same origin, so mirror the job here too.
const JOB_CACHE_KEY = "bulkBatchJobCache"

function readCachedJob(): BatchJob | null {
  try {
    const raw = localStorage.getItem(JOB_CACHE_KEY)
    return raw ? (JSON.parse(raw) as BatchJob) : null
  } catch {
    return null
  }
}

function writeCachedJob(job: BatchJob | null): void {
  try {
    if (job) localStorage.setItem(JOB_CACHE_KEY, JSON.stringify(job))
    else localStorage.removeItem(JOB_CACHE_KEY)
  } catch {
    // ignore
  }
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

// Google Photos shows its own authoritative count in a specific span. Use it to
// know when we've collected everything and to log mismatches for debugging.
function getGoogleSelectedCount(): number {
  const el = document.querySelector(".rtExYb")
  if (!el?.textContent) return 0
  const m = el.textContent.trim().match(/^(\d+)/)
  return m ? parseInt(m[1], 10) : 0
}

// Google Photos scrolls an INNER element, not the window — document.scrollingElement
// reports scrollHeight === clientHeight, so window.scrollTo is a no-op. Walk up from
// a photo tile to the nearest ancestor that actually overflows vertically; that's the
// grid's real scroll container.
function findScrollContainer(): HTMLElement {
  const anchor = document.querySelector("a[href*='/photo/']")
  let node: HTMLElement | null = (anchor?.parentElement as HTMLElement | null) ?? null
  while (node && node !== document.body) {
    const oy = getComputedStyle(node).overflowY
    if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 50) {
      return node
    }
    node = node.parentElement
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement
}

// Scroll the entire grid top-to-bottom, collecting every selected tile's URL into
// `acc`. Only ADDs — never deletes — because the virtualizer may briefly render
// tiles unchecked before settling. Stops early once acc matches Google's own count.
async function collectAllSelected(acc: Set<string>): Promise<void> {
  const googleCount = getGoogleSelectedCount()

  // Scroll the real inner container, not the window (see findScrollContainer).
  const scroller = findScrollContainer()
  const savedScroll = scroller.scrollTop
  const prevBehavior = scroller.style.scrollBehavior
  scroller.style.scrollBehavior = "auto"

  const scan = () => {
    document.querySelectorAll<HTMLAnchorElement>("a[href*='/photo/']").forEach((anchor) => {
      const checkbox = checkboxForAnchor(anchor)
      if (checkbox?.getAttribute("aria-checked") === "true") acc.add(anchor.href)
    })
  }

  // Keep scanning at the current position until no new URLs appear (virtualizer settled).
  const stableScan = async () => {
    let prev = -1
    let retries = 0
    while (acc.size !== prev && retries < 5) {
      prev = acc.size
      await nextFrame()
      scan()
      if (acc.size !== prev) await sleep(80)
      retries++
    }
  }

  scroller.scrollTop = 0
  await sleep(300)
  await stableScan()

  // Overlapping steps (< viewport height) so no row can slip between two scroll
  // positions without passing through the viewport for the virtualizer to render.
  const step = Math.max(200, Math.round(scroller.clientHeight * 0.7))
  let lastTop = -1
  let steps = 0
  while (Math.round(scroller.scrollTop) !== lastTop) {
    if (googleCount > 0 && acc.size >= googleCount) break
    lastTop = Math.round(scroller.scrollTop)
    scroller.scrollTop = lastTop + step
    await sleep(120)
    await stableScan()
    if (++steps > 400) break
  }

  scroller.style.scrollBehavior = prevBehavior
  scroller.scrollTop = savedScroll
}

// Resolve the photo URL for a grid-tile selection checkbox. Walk UP from the
// checkbox until we find an ancestor that contains exactly ONE photo anchor — that
// ancestor is the tile boundary. Stopping at exactly-1 prevents grabbing a sibling
// tile's URL when ancestors are shared containers holding multiple tiles.
function urlForCheckbox(el: Element): string {
  // Fast path: checkbox is directly inside an <a>
  const direct = el.closest("a[href*='/photo/']") as HTMLAnchorElement | null
  if (direct) return direct.href
  // Walk up looking for the smallest container with exactly one photo link
  let node: Element | null = el.parentElement
  for (let d = 0; d < 10 && node; d++) {
    const anchors = node.querySelectorAll<HTMLAnchorElement>("a[href*='/photo/']")
    if (anchors.length === 1) return anchors[0].href
    if (anchors.length > 1) break  // crossed tile boundary — stop
    node = node.parentElement
  }
  return ""
}

// Fire a full pointer+mouse sequence at the element's centre. Google Photos grid
// tiles don't reliably respond to a bare .click(), so replay the gesture.
function simulateClick(el: Element): void {
  const r = el.getBoundingClientRect()
  const opts: MouseEventInit = {
    bubbles: true, cancelable: true, view: window,
    clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
  }
  el.dispatchEvent(new PointerEvent("pointerover", opts))
  el.dispatchEvent(new PointerEvent("pointerenter", opts))
  el.dispatchEvent(new MouseEvent("mouseover", opts))
  el.dispatchEvent(new PointerEvent("pointerdown", opts))
  el.dispatchEvent(new MouseEvent("mousedown", opts))
  el.dispatchEvent(new PointerEvent("pointerup", opts))
  el.dispatchEvent(new MouseEvent("mouseup", opts))
  el.dispatchEvent(new MouseEvent("click", opts))
}

// The stable photo identifier from a Google Photos URL (the segment after /photo/).
function photoIdFromUrl(url: string): string {
  const m = url.match(/\/photo\/([^/?#]+)/)
  return m ? m[1] : ""
}

// Given a photo tile's <a href>, find the selection checkbox that belongs to the
// SAME tile. Walk up from the anchor to the smallest ancestor that contains a
// checkbox and no more than this one photo anchor — that ancestor is the tile.
// (Walking *up from the checkbox* instead is ambiguous: a shared container holds
// many tiles' anchors, so querySelector returns the wrong one — the 3/2 bug.)
function checkboxForAnchor(anchor: Element): Element | null {
  let node: Element | null = anchor
  for (let d = 0; d < 6 && node; d++) {
    const checkbox = node.querySelector('[role="checkbox"]')
    if (checkbox && node.querySelectorAll("a[href*='/photo/']").length <= 1) {
      return checkbox
    }
    node = node.parentElement
  }
  return null
}

function isVisible(el: Element): boolean {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

// The selection checkbox for a photo id, resolved to the *visible grid tile*.
// A photo id can appear in several anchors (the grid tile plus off-screen or
// duplicate links); picking the first DOM match clicks an element that never
// reflects as checked — the "11/11 but selection: 9" + infinite-retry bug. So
// scan all matching anchors and prefer one whose checkbox is actually visible.
function tileCheckboxForId(id: string): Element | null {
  let fallback: Element | null = null
  for (const a of Array.from(document.querySelectorAll(`a[href*="${id}"]`))) {
    const cb = checkboxForAnchor(a)
    if (!cb) continue
    if (isVisible(cb)) return cb
    fallback ??= cb
  }
  return fallback
}

// Re-tick Google's blue selection checkmarks for the given photo URLs so a
// chained ("+") batch *looks* selected. Driven by target URL → visible tile (one
// click per target, correct tile). Best-effort: only tiles currently in the
// (virtualized) grid DOM can be clicked — off-screen photos stay in addMoreUrls
// as the authoritative set even if not visibly checked. Returns # re-selected.
function reselectPhotosInGrid(targetUrls: string[]): number {
  if (targetUrls.length === 0) return 0
  let clicked = 0
  const seen = new Set<string>()
  for (const url of targetUrls) {
    const id = photoIdFromUrl(url)
    if (!id || seen.has(id)) continue
    seen.add(id)
    const checkbox = tileCheckboxForId(id)
    if (checkbox && checkbox.getAttribute("aria-checked") !== "true") {
      simulateClick(checkbox)
      clicked++
    }
  }
  return clicked
}

// How many distinct target tiles are currently selected (aria-checked).
function countSelectedTargets(targetUrls: string[]): number {
  let sel = 0
  const seen = new Set<string>()
  for (const url of targetUrls) {
    const id = photoIdFromUrl(url)
    if (!id || seen.has(id)) continue
    seen.add(id)
    if (tileCheckboxForId(id)?.getAttribute("aria-checked") === "true") sel++
  }
  return sel
}

// How many distinct target tiles currently exist in the grid DOM at all (ticked
// or not). Zero means the grid hasn't streamed in yet — common on slow wifi — as
// opposed to tiles present but off-screen/unclickable. The retry loop must tell
// these apart so it doesn't give up while the page is still loading.
function countPresentTargets(targetUrls: string[]): number {
  let present = 0
  const seen = new Set<string>()
  for (const url of targetUrls) {
    const id = photoIdFromUrl(url)
    if (!id || seen.has(id)) continue
    seen.add(id)
    if (tileCheckboxForId(id)) present++
  }
  return present
}

// After a batch finishes the page reloads back to the grid, which streams in
// asynchronously — tiles may not exist yet when we first try to re-tick. Retry
// (idempotent: already-checked tiles are skipped) until every target is selected.
//
// A "stall" (no selection progress) only counts once tiles are actually present
// in the DOM — i.e. the grid loaded but the remaining targets are off-screen and
// can't be clicked. While zero targets are present the grid is still streaming in
// (slow wifi), so we keep waiting without burning the stall budget. Conflating
// "still loading" with "stalled" is what made auto-reselect give up after ~1.2s
// and force a manual "+" press.
const RESELECT_MAX_TRIES = 40   // ~12s at 300ms — tolerant of slow grid streaming
const RESELECT_MAX_STALLS = 4
function reselectWhenReady(targetUrls: string[], tries = 0, prev = -1, stalls = 0): void {
  reselectPhotosInGrid(targetUrls)
  const sel = countSelectedTargets(targetUrls)
  if (sel >= targetUrls.length || tries >= RESELECT_MAX_TRIES) return
  const present = countPresentTargets(targetUrls)
  const nextStalls = present > 0 && sel <= prev ? stalls + 1 : 0
  if (nextStalls >= RESELECT_MAX_STALLS) return
  setTimeout(() => reselectWhenReady(targetUrls, tries + 1, sel, nextStalls), 300)
}

function CompletionBanner({ completion, onDismiss, onAddMore }: { completion: BatchCompletion; onDismiss: () => void; onAddMore?: () => void }) {
  return (
    <DoneCard
      doneCount={completion.done}
      actionName={getActionName(completion.action)}
      onAddMore={completion.photoUrls?.length > 0 ? onAddMore : undefined}
      onDismiss={onDismiss}
      celebrate
    />
  )
}

export default function BulkRoot() {
  const [gpState, setGpState] = useState<GooglePhotosState>({
    isSelectionMode: false,
    selectedCount: 0,
    toolbarNode: null,
    photoUrls: [],
  })
  const [panelOpen, setPanelOpen] = useState(false)
  const [batchState, setBatchState] = useState<BatchState>(() => {
    const cached = readCachedJob()
    return cached ? jobToBatchState(cached) : DEFAULT_BATCH
  })
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [mountNode, setMountNode] = useState<Element | null>(null)
  const [completion, setCompletion] = useState<BatchCompletion | null>(null)
  // Photo set to re-target when "+" is clicked from a done card. Independent of
  // gpState (Google's DOM selection), which doesn't survive the full-page reload
  // that happens when a batch finishes — see docs/superpowers/specs/2026-06-11-completion-chaining-design.md
  const [addMoreUrls, setAddMoreUrls] = useState<string[] | null>(null)
  const [theme, setThemeState] = useState<Theme>(getStoredTheme)
  // Accumulates selected photo URLs across virtualizer scroll cycles. Google
  // Photos removes tiles from the DOM when they scroll far out of view, so a
  // plain querySelectorAll only captures the ~30-40 visible tiles. We add URLs
  // when a tile appears as aria-checked="true" and remove them only when we
  // explicitly see aria-checked="false" for that tile. The set is cleared when
  // selection mode exits entirely.
  const selectedUrlsRef = useRef<Set<string>>(new Set())
  const [isCollecting, setIsCollecting] = useState(false)
  // Ref mirror of isCollecting so detect() (a stale closure) can read it without re-creating the observer.
  const isCollectingRef = useRef(false)
  // True once we've done a full scroll-to-collect for the current selection.
  const collectionDoneRef = useRef(false)
  const changeTheme = useCallback((t: Theme) => {
    setThemeState(t)
    setStoredTheme(t)
  }, [])

  // ── Onboarding ─────────────────────────────────────────────────────────────
  useEffect(() => {
    isOnboardingDone().then((done) => {
      if (!done) setShowOnboarding(true)
    })
  }, [])

  useEffect(() => {
    readCompletion().then((c) => {
      if (!c) return
      if (Date.now() - c.ts < 15000) {
        setCompletion(c)
        clearCompletion()
        // Auto-prime the next chained batch: re-tick the just-processed photos
        // and remember them, so the grid already shows them selected and "+"
        // only needs to open the action panel.
        if (c.photoUrls?.length > 0) {
          setAddMoreUrls(c.photoUrls)
          reselectWhenReady(c.photoUrls)
        }
      }
    })
  }, [])

  // ── Restore batch state on mount ───────────────────────────────────────────
  useEffect(() => {
    // Fast path: read storage directly so the widget appears in ~1ms, not ~100ms.
    // The background message follows to validate the job is still actively running.
    chrome.storage.local.get(["bulkBatchJob"], (result) => {
      const job = result.bulkBatchJob as BatchJob | undefined
      if (job) {
        setBatchState(jobToBatchState(job))
        writeCachedJob(job)
      } else {
        // No job in storage — the cache (if any) is stale, e.g. the batch
        // finished and cleared its job during the final navigation.
        setBatchState(DEFAULT_BATCH)
        writeCachedJob(null)
      }
    })
    chrome.runtime.sendMessage({ type: "get-batch-state" }, (resp: { ok: boolean; job?: BatchJob; running?: boolean } | undefined) => {
      if (chrome.runtime.lastError) return
      if (resp?.ok && resp.job && resp.running) {
        setBatchState(jobToBatchState(resp.job))
        writeCachedJob(resp.job)
      } else if (resp?.ok) {
        setBatchState(DEFAULT_BATCH)
        writeCachedJob(null)
      }
    })
  }, [])

  // ── Live progress updates via storage ─────────────────────────────────────
  useEffect(() => {
    const handler = (changes: Record<string, chrome.storage.StorageChange>) => {
      const change = changes["bulkBatchJob"]
      if (!change) return
      if (change.newValue) {
        const job = change.newValue as BatchJob
        setBatchState(jobToBatchState(job))
        writeCachedJob(job)
      } else {
        setBatchState((s) => ({ ...s, currentIndex: s.totalPhotos }))
        writeCachedJob(null)
      }
    }
    chrome.storage.onChanged.addListener(handler)
    return () => chrome.storage.onChanged.removeListener(handler)
  }, [])

  // ── Listen for batch-done / batch-error from background ───────────────────
  useEffect(() => {
    const handler = (message: unknown) => {
      if (!message || typeof message !== "object") return
      const msg = message as Record<string, unknown>
      if (msg.type === "batch-done" || msg.type === "batch-error") {
        setBatchState((s) => ({ ...s, currentIndex: s.totalPhotos }))
      }
    }
    chrome.runtime.onMessage.addListener(handler)
    return () => chrome.runtime.onMessage.removeListener(handler)
  }, [])

  // ── Selection observer ─────────────────────────────────────────────────────
  useEffect(() => {
    const acc = selectedUrlsRef.current
    let lastCount = -1
    const detect = () => {
      const shareBtn = document.querySelector(SELECTORS.SELECTION_TOOLBAR)

      // Update the accumulator from all checkboxes currently in the DOM.
      // Checked tiles add their URL; explicitly unchecked tiles remove it.
      // Tiles absent from the DOM (virtualized away) are left in the set —
      // they are still selected; we just can't see them right now.
      // During scroll-to-collect the virtualizer briefly shows tiles as unchecked
      // before settling — skip deletes while collecting so those transient states
      // don't wipe URLs we already accumulated.
      const collecting = isCollectingRef.current
      document.querySelectorAll<HTMLAnchorElement>("a[href*='/photo/']").forEach((anchor) => {
        const checkbox = checkboxForAnchor(anchor)
        if (!checkbox) return
        if (checkbox.getAttribute("aria-checked") === "true") {
          acc.add(anchor.href)
        } else if (!collecting) {
          acc.delete(anchor.href)
        }
      })

      const count = acc.size

      if (count !== lastCount) {
        lastCount = count
      }

      // Show from the first selected photo, not the second — the button stays
      // put as the selection grows instead of popping into existence, and a
      // one-photo batch is perfectly valid.
      // detect() runs on every DOM mutation, and mounting our own button is
      // itself a mutation. Returning a fresh state object unconditionally
      // makes that a feedback loop, so only commit when something changed.
      const applyState = (next: GooglePhotosState) =>
        setGpState((prev) =>
          prev.isSelectionMode === next.isSelectionMode &&
          prev.selectedCount === next.selectedCount &&
          prev.toolbarNode === next.toolbarNode &&
          prev.photoUrls.length === next.photoUrls.length
            ? prev
            : next
        )

      if (count >= 1 && shareBtn) {
        const mount = getOrCreateMountPoint(shareBtn)
        const urls = Array.from(acc)
        applyState({ isSelectionMode: true, selectedCount: count, toolbarNode: shareBtn, photoUrls: urls })
        setMountNode((prev) => (prev === mount ? prev : mount))
      } else if (count >= 1 && !shareBtn) {
        applyState({ isSelectionMode: false, selectedCount: count, toolbarNode: null, photoUrls: [] })
        setMountNode(null)
      } else {
        document.getElementById(MOUNT_ID)?.remove()
        if (!isCollectingRef.current) {
          acc.clear()
          collectionDoneRef.current = false
        }
        applyState({ isSelectionMode: false, selectedCount: count, toolbarNode: null, photoUrls: [] })
        setMountNode(null)
        if (count === 0) setPanelOpen(false)
      }
    }
    const observer = new MutationObserver(detect)
    observer.observe(document.body, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["aria-selected", "aria-checked", "class", "data-selected"],
    })
    detect()
    return () => {
      observer.disconnect()
      document.getElementById(MOUNT_ID)?.remove()
    }
  }, [])

  // ── Batch commands ─────────────────────────────────────────────────────────

  const handleStartBatch = useCallback(
    async (action: BatchAction) => {
      const urls = addMoreUrls ?? gpState.photoUrls
      const job: BatchJob = {
        action,
        photoUrls: urls,
        index: 0,
        done: 0,
        skipped: 0,
        attempts: 0,
        returnUrl: window.location.href,
        startedAt: Date.now(),
      }
      chrome.runtime.sendMessage({ type: "start-batch", job }, (resp: { ok: boolean } | undefined) => {
        if (!resp?.ok) console.error("[Bulk] start-batch rejected:", resp)
        else {
          setBatchState({ ...jobToBatchState(job), currentIndex: 0 })
        }
      })
      setAddMoreUrls(null)
    },
    [gpState.photoUrls, addMoreUrls]
  )

  const shouldRender = gpState.isSelectionMode || batchState.isRunning || showOnboarding || !!completion

  if (!shouldRender) return null

  return (
    <div data-bulk-theme={resolveTheme(theme)} style={{ display: "contents" }}>
      {mountNode && gpState.isSelectionMode &&
        createPortal(
          <BulkButton
            isOpen={panelOpen}
            isCollecting={isCollecting}
            onClick={async () => {
              setAddMoreUrls(null)
              const opening = !panelOpen
              setPanelOpen((o) => !o)
              if (opening && !collectionDoneRef.current) {
                setIsCollecting(true)
                isCollectingRef.current = true
                await collectAllSelected(selectedUrlsRef.current)
                isCollectingRef.current = false
                setIsCollecting(false)
                collectionDoneRef.current = true
                const urls = Array.from(selectedUrlsRef.current)
                setGpState((s) => ({ ...s, photoUrls: urls, selectedCount: urls.length }))
              }
            }}
          />,
          mountNode
        )
      }

      {panelOpen && (
        <ActionPanel
          selectedCount={addMoreUrls ? addMoreUrls.length : gpState.selectedCount}
          googleCount={getGoogleSelectedCount()}
          isCollecting={isCollecting}
          anchorEl={gpState.toolbarNode}
          onClose={() => setPanelOpen(false)}
          onStartBatch={handleStartBatch}
          theme={theme}
          onThemeChange={changeTheme}
        />
      )}

      {completion && (
        <CompletionBanner
          completion={completion}
          onDismiss={() => setCompletion(null)}
          onAddMore={() => {
            // Photos were already re-ticked + remembered when the completion
            // appeared; "+" just opens the action panel. Re-tick again in case
            // the user deselected in the meantime (idempotent).
            setAddMoreUrls(completion.photoUrls)
            reselectPhotosInGrid(completion.photoUrls)
            setPanelOpen(true)
          }}
        />
      )}

      {batchState.isRunning && (
        <ProgressWidget
          state={batchState}
          onPause={() => chrome.runtime.sendMessage({ type: "pause-batch" })}
          onResume={() => chrome.runtime.sendMessage({ type: "resume-batch" })}
          onStop={() => {
            chrome.runtime.sendMessage({ type: "stop-batch" })
            writeCachedJob(null)
            setBatchState(DEFAULT_BATCH)
          }}
          onDismiss={() => {
            writeCachedJob(null)
            setBatchState(DEFAULT_BATCH)
          }}
          onAddMore={() => {
            setAddMoreUrls(batchState.photoUrls)
            reselectPhotosInGrid(batchState.photoUrls)
            setPanelOpen(true)
          }}
        />
      )}

      {showOnboarding && (
        <OnboardingModal onDone={() => setShowOnboarding(false)} />
      )}
    </div>
  )
}

function BulkButton({ isOpen, onClick, isCollecting }: { isOpen: boolean; onClick: () => void; isCollecting?: boolean }) {
  const [hovered, setHovered] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [offsetY, setOffsetY] = useState(0)
  // Hard stop for the align loop. Measuring ourselves against a sibling can
  // oscillate by a pixel on some layouts; without a cap that becomes an
  // infinite setState loop (React #185) that takes the whole tree down.
  const alignPasses = useRef(0)

  // The toolbar may or may not be a flex container. alignSelf covers the flex
  // case. For non-flex, measure a real sibling and apply translateY to align
  // vertical centres. We also watch the row element itself (not body) so the
  // observer fires when Google's toolbar settles, and add two delayed retries
  // to catch late layout passes.
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const align = () => {
      if (alignPasses.current > 20) return
      const row = document.getElementById(MOUNT_ID)?.parentElement
      // Exclude our own button by containment, not by aria-label — a label
      // rename must never silently turn this into "measure against myself".
      const sibling = row
        ? Array.from(row.querySelectorAll<HTMLElement>("button")).find(
            (b) => !wrapper.contains(b)
          )
        : undefined
      if (!sibling) return
      const sibRect = sibling.getBoundingClientRect()
      const ownRect = wrapper.getBoundingClientRect()
      if (!ownRect.height || !sibRect.height) return
      const sibCenter = sibRect.top + sibRect.height / 2
      const ownCenter = ownRect.top + ownRect.height / 2 - offsetY
      const delta = Math.round(sibCenter - ownCenter)
      // Ignore sub-2px churn; only a real misalignment is worth a re-render.
      if (Math.abs(delta - offsetY) > 1) {
        alignPasses.current += 1
        setOffsetY(delta)
      }
    }
    align()
    const t1 = setTimeout(align, 100)
    const t2 = setTimeout(align, 500)
    const row = document.getElementById(MOUNT_ID)?.parentElement
    const ro = new ResizeObserver(align)
    ro.observe(row ?? document.body)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      ro.disconnect()
    }
  }, [offsetY])

  return (
    <div
      ref={wrapperRef}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        marginRight: "8px", flexShrink: 0, verticalAlign: "middle",
        alignSelf: "center",
        transform: offsetY ? `translateY(${offsetY}px)` : undefined,
      }}
    >
      <button
        onClick={isCollecting ? undefined : onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          height: "36px", padding: "0 16px", borderRadius: "3px",
          // Deliberately not Material: solid ink border + hard offset shadow.
          // Pressed state removes the shadow and shifts, so it reads as physical.
          backgroundColor: hovered || isOpen ? "#0f766e" : "#0d9488",
          color: "#ffffff",
          fontSize: "12px", fontWeight: 800,
          fontFamily: 'Archivo, "Helvetica Neue", Helvetica, Arial, sans-serif',
          textTransform: "uppercase", letterSpacing: "0.06em",
          border: "3px solid #0a0a0a",
          boxShadow: isOpen ? "none" : "3px 3px 0 0 #0a0a0a",
          transform: isOpen ? "translate(3px, 3px)" : undefined,
          cursor: isCollecting ? "default" : "pointer",
          outline: "none", userSelect: "none",
          transition: "background-color 80ms ease, transform 80ms ease, box-shadow 80ms ease",
          flexShrink: 0,
          opacity: isCollecting ? 0.7 : 1,
        }}
        aria-label="Bulk edit photos"
        aria-expanded={isOpen}
      >
        {isCollecting ? "···" : "Bulk Edit"}
      </button>
    </div>
  )
}
