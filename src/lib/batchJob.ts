import type { BatchAction } from "./types"

// A batch is persisted so it survives full page reloads (Google's virtualized grid forces us to
// hard-navigate sometimes, which destroys the content script and its in-memory loop). On every
// content-script mount we look for an unfinished job and resume it from `index`.
const JOB_KEY = "bulkBatchJob"

export interface BatchJob {
  action: BatchAction
  photoUrls: string[]
  index: number // next photo to process (0-based)
  done: number
  skipped: number
  attempts: number // attempts at the CURRENT index — loop-guard against a photo that keeps reloading
  returnUrl: string
  startedAt: number
}

export async function readJob(): Promise<BatchJob | null> {
  const r = await chrome.storage.local.get(JOB_KEY)
  return (r[JOB_KEY] as BatchJob | undefined) ?? null
}

export async function writeJob(job: BatchJob): Promise<void> {
  await chrome.storage.local.set({ [JOB_KEY]: job })
}

export async function clearJob(): Promise<void> {
  await chrome.storage.local.remove(JOB_KEY)
}

// ── Completion notification ───────────────────────────────────────────────────
// Written just before the tab navigates away so the new content script at
// returnUrl can read it on mount and fire confetti there instead of mid-nav.

export interface BatchCompletion {
  done: number
  skipped: number
  ts: number
  photoUrls: string[]
  action: BatchAction
}

const COMPLETION_KEY = "bulkLastCompletion"

export async function writeCompletion(
  done: number,
  skipped: number,
  photoUrls: string[],
  action: BatchAction
): Promise<void> {
  await chrome.storage.local.set({ [COMPLETION_KEY]: { done, skipped, ts: Date.now(), photoUrls, action } })
}

export async function readCompletion(): Promise<BatchCompletion | null> {
  const r = await chrome.storage.local.get(COMPLETION_KEY)
  return (r[COMPLETION_KEY] as BatchCompletion | undefined) ?? null
}

export async function clearCompletion(): Promise<void> {
  await chrome.storage.local.remove(COMPLETION_KEY)
}
