function lastErr(): Error | undefined {
  return chrome.runtime.lastError
    ? new Error(chrome.runtime.lastError.message)
    : undefined
}

export function cdpAttach(tabId: number): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.debugger.attach({ tabId }, "1.3", () => {
      const e = lastErr(); e ? reject(e) : resolve()
    })
  })
}

export function cdpDetach(tabId: number): Promise<void> {
  return new Promise((resolve) => {
    chrome.debugger.detach({ tabId }, () => {
      lastErr() // consume, don't throw — tab may already be gone
      resolve()
    })
  })
}

export function cdpSend<T = unknown>(
  tabId: number,
  method: string,
  params: object = {}
): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.debugger.sendCommand({ tabId }, method, params, (result) => {
      const e = lastErr(); e ? reject(e) : resolve(result as T)
    })
  })
}

// Hardware left click at viewport coordinates — produces isTrusted=true events.
export async function cdpClick(tabId: number, x: number, y: number): Promise<void> {
  const base = { x, y, button: "left", clickCount: 1, modifiers: 0 }
  await cdpSend(tabId, "Input.dispatchMouseEvent", { ...base, type: "mousePressed" })
  await cdpSend(tabId, "Input.dispatchMouseEvent", { ...base, type: "mouseReleased" })
}

// Run a JS expression in the tab and return the result value.
// Expression must be synchronous or return a primitive/plain-object.
export async function cdpEval<T = unknown>(tabId: number, expression: string): Promise<T> {
  const res = await cdpSend<{
    result: { value?: T; description?: string }
    exceptionDetails?: { exception?: { description?: string } }
  }>(tabId, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: false })
  if (res.exceptionDetails) {
    const msg = res.exceptionDetails.exception?.description ?? expression
    throw new Error(`cdpEval threw: ${msg}`)
  }
  return res.result.value as T
}

// Navigate the tab and wait for the load to settle (Page.loadEventFired).
// Auto-dismisses any "Leave site?" beforeunload dialog that Chrome shows when
// navigating away from Google Photos' open editor (e.g. when a filter was
// already applied and we skipped saveEdit but the editor is still open).
export async function cdpNavigate(tabId: number, url: string, timeout = 30000): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.debugger.onEvent.removeListener(handler)
      reject(new Error(`cdpNavigate timed out waiting for Page.loadEventFired: ${url}`))
    }, timeout)
    const handler = (source: chrome.debugger.Debuggee, method: string) => {
      if (source.tabId !== tabId) return
      if (method === "Page.javascriptDialogOpening") {
        // "Leave site?" fires when we navigate away from an open editor; accept=true means "Leave"
        cdpSend(tabId, "Page.handleJavaScriptDialog", { accept: true }).catch(() => undefined)
        return
      }
      if (method === "Page.loadEventFired") {
        clearTimeout(timer)
        chrome.debugger.onEvent.removeListener(handler)
        resolve()
      }
    }
    chrome.debugger.onEvent.addListener(handler)
    // Enable Page events and navigate — listener is already registered so no race window.
    cdpSend(tabId, "Page.enable", {}).then(() =>
      cdpSend(tabId, "Page.navigate", { url })
    ).catch((err) => {
      clearTimeout(timer)
      chrome.debugger.onEvent.removeListener(handler)
      reject(err)
    })
  })
}

// Poll location.href in the tab until predicate passes or timeout expires.
export async function cdpWaitForUrl(
  tabId: number,
  predicate: (url: string) => boolean,
  timeout = 15000
): Promise<void> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const href = await cdpEval<string>(tabId, "location.href")
    if (predicate(href)) return
    await new Promise((r) => setTimeout(r, 300))
  }
  const url = await cdpEval<string>(tabId, "location.href")
  throw new Error(`cdpWaitForUrl timed out on: ${url}`)
}

// Poll document.querySelector in the tab until the element exists, then return
// its viewport-center coordinates (for cdpClick).
export async function cdpWaitForElement(
  tabId: number,
  selector: string,
  timeout = 15000
): Promise<{ x: number; y: number }> {
  const deadline = Date.now() + timeout
  // Scan ALL matches and return the first VISIBLE one — some aria-labels are
  // ambiguous (e.g. "Vivid" exists as both a hidden Suggestions preset and a
  // visible Filters tile). querySelector would return the first in DOM order,
  // which can be the hidden duplicate; we want the on-screen element.
  const expr = `
    (function() {
      for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      }
      return null;
    })()
  `
  while (Date.now() < deadline) {
    const result = await cdpEval<{ x: number; y: number } | null>(tabId, expr)
    if (result) return result
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`cdpWaitForElement timed out: ${selector}`)
}
