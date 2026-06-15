// Durable breadcrumb trace for the CDP batch.
//
// console.log in an MV3 service worker is unreliable: when Chrome recycles the
// worker, DevTools detaches and the console is wiped, so logs vanish exactly
// when a batch dies. This writes a ring buffer of the last steps to
// chrome.storage.local so the trail SURVIVES a worker restart.
//
// To read the trail from any photos.google.com tab console:
//   chrome.storage.local.get("bulkTrace", (r) => console.table(r.bulkTrace))

const TRACE_KEY = "bulkTrace"
const MAX_ENTRIES = 60

export interface TraceEntry {
  t: number      // ms since epoch
  step: string   // human-readable step label
}

export async function trace(step: string): Promise<void> {
  const line = `[Bulk/bg] ${step}`
  console.log(line)
  try {
    const cur = (await chrome.storage.local.get(TRACE_KEY))[TRACE_KEY] as TraceEntry[] | undefined
    const next = [...(cur ?? []), { t: Date.now(), step }].slice(-MAX_ENTRIES)
    await chrome.storage.local.set({ [TRACE_KEY]: next })
  } catch {
    // storage may be unavailable during teardown — console line already emitted
  }
}

// Wipe the trail at the start of a fresh batch so stale steps don't confuse.
export async function traceReset(): Promise<void> {
  try {
    await chrome.storage.local.set({ [TRACE_KEY]: [] })
  } catch {
    // ignore
  }
}
