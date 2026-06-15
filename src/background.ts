import { type BatchJob, readJob, writeJob, clearJob } from "./lib/batchJob"
import { cdpAttach, cdpDetach } from "./lib/cdp"
import { cdpRunBatch, type CdpCancelSignal } from "./lib/cdp-runner"

// ── Install hook ─────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") {
    chrome.tabs.create({ url: "https://photos.google.com" })
  }
})

// ── In-memory session state ───────────────────────────────────────────────────

let activeTabId: number | null = null
let cancelSignal: CdpCancelSignal | null = null
let heartbeat: ReturnType<typeof setInterval> | null = null

// ── Service-worker keepalive ───────────────────────────────────────────────────
// Chrome terminates an idle MV3 worker after ~30s. A batch has quiet windows
// (e.g. waiting for a slow photo to fire `load`) with no Chrome API calls, so the
// worker can be killed mid-batch — the loop dies ("stuck") and the debugger
// detaches ("No tab with given id"). Pinging an API every 20s prevents that.
function startHeartbeat(): void {
  if (heartbeat) return
  heartbeat = setInterval(() => {
    chrome.runtime.getPlatformInfo().catch(() => undefined)
  }, 20000)
}

function stopHeartbeat(): void {
  if (heartbeat) { clearInterval(heartbeat); heartbeat = null }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function broadcast(tabId: number, message: unknown): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, message)
  } catch {
    // Content script may not be mounted yet (page still loading) — ignore
  }
}

async function runBatch(tabId: number, job: BatchJob): Promise<void> {
  activeTabId = tabId
  cancelSignal = { cancelled: false, paused: false }

  startHeartbeat()
  try {
    await cdpAttach(tabId)

    const { done, skipped } = await cdpRunBatch(
      tabId,
      job,
      cancelSignal,
      () => { /* progress flows via chrome.storage.onChanged */ }
    )

    await cdpDetach(tabId)
    await broadcast(tabId, { type: "batch-done", done, skipped })
  } catch (err) {
    await cdpDetach(tabId).catch(() => undefined)
    console.error("[Bulk/bg] batch error:", err)
    await clearJob()
    await broadcast(tabId, { type: "batch-error", error: String(err) })
  } finally {
    stopHeartbeat()
    activeTabId = null
    cancelSignal = null
  }
}

// ── Message listener ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (message: unknown, sender: chrome.runtime.MessageSender, sendResponse: (r: unknown) => void) => {
    if (!message || typeof message !== "object") return false
    const msg = message as Record<string, unknown>
    const tabId = sender.tab?.id ?? activeTabId

    switch (msg.type) {
      case "start-batch": {
        if (!tabId) { sendResponse({ ok: false, error: "no tabId" }); return false }
        const job = msg.job as BatchJob
        writeJob(job).then(() => runBatch(tabId, job)).catch((err: Error) => {
          console.error("[Bulk/bg] start-batch failed:", err)
          broadcast(tabId, { type: "batch-error", error: String(err) })
        })
        sendResponse({ ok: true })
        return false
      }

      case "stop-batch": {
        if (cancelSignal) { cancelSignal.cancelled = true }
        void clearJob()
        sendResponse({ ok: true })
        return false
      }

      case "pause-batch": {
        if (cancelSignal) cancelSignal.paused = true
        sendResponse({ ok: true })
        return false
      }

      case "resume-batch": {
        if (cancelSignal) cancelSignal.paused = false
        sendResponse({ ok: true })
        return false
      }

      case "open-tab": {
        chrome.tabs.create({ url: msg.url as string })
        sendResponse({ ok: true })
        return false
      }

      case "get-batch-state": {
        readJob().then((job) => sendResponse({ ok: true, job, running: !!cancelSignal }))
        return true
      }

      default:
        return false
    }
  }
)

// ── Resume on extension restart ───────────────────────────────────────────────

chrome.runtime.onStartup.addListener(async () => {
  const job = await readJob()
  if (!job) return
  const [tab] = await chrome.tabs.query({ url: "https://photos.google.com/*", active: true })
  if (!tab?.id) return
  await runBatch(tab.id, job)
})
