# Chorus — Bulk Photo Editor for Google Photos

Google Photos edits one photo at a time. Chorus applies the same edit to every
photo you've selected — enhance, filter, crop, rotate, description, revert.

It does this by driving Google Photos' own editor, click by click, in your own
browser. Nothing is uploaded, no account is required, and there are no limits.

**Free and open source (MIT).**

---

## What it does

Select photos in Google Photos, click **Bulk** in the selection toolbar, pick an
action:

| Action | What it does |
|---|---|
| **Enhance** | Applies Google Photos' one-tap auto-enhance to every selected photo |
| **Filter** | Applies a built-in look (Vivid, Playa, Honey, Isla, Desert, …) across the selection |
| **Crop** | Sets a consistent aspect ratio — 1:1, 4:5, 16:9, 3:2, and more |
| **Rotate** | Rotates or flips every selected photo |
| **Description** | Writes or appends the same caption across the selection |
| **Revert** | Undoes edits back to the original, in bulk |

A progress widget tracks the run, so you can pause it or walk away. If Chrome
restarts or the tab closes mid-batch, the job resumes where it left off.

## How it works

Google Photos' editor only responds to trusted input events — synthetic DOM
events dispatched from a content script (`isTrusted: false`) are ignored. Chorus
uses the Chrome DevTools Protocol (`Input.dispatchMouseEvent` / `dispatchKeyEvent`)
to generate real input against the editor, performing exactly the actions you
would perform by hand.

This is why the extension requests the `debugger` permission, and why Chrome
shows a "debugging this browser" banner while a batch runs. The debugger is
attached only to the active `photos.google.com` tab, only while a batch you
started is running, and is detached the moment it finishes, pauses, or errors.

## Privacy

Your photos never leave your browser. There is no server, no analytics, no
network request of any kind at runtime. The only thing written to disk is your
theme preference, an onboarding flag, and in-progress batch state — all in
`chrome.storage.local`.

You don't have to take that on faith; the whole thing is in `src/`.

## Permissions

| Permission | Reason |
|---|---|
| `debugger` | Drives the Google Photos editor via CDP (see above) |
| `storage` | Theme preference, onboarding flag, resumable batch state |
| `activeTab` | Identifies the current Google Photos tab |
| `host_permissions: photos.google.com` | The only site the extension runs on |

## Install

**From the Chrome Web Store:** _(link once the listing is live)_

**From source:**

```bash
git clone https://github.com/heyitsR1/chorus-google-photos.git
cd chorus-google-photos
pnpm install
pnpm build
```

Then open `chrome://extensions`, enable Developer mode, and **Load unpacked**
from `build/chrome-mv3-prod`.

## Development

Requires Node ≥ 18 and [pnpm](https://pnpm.io/).

```bash
pnpm dev     # dev build with HMR → build/chrome-mv3-dev
pnpm build   # production build   → build/chrome-mv3-prod
pnpm test    # vitest
```

Built with [Plasmo](https://docs.plasmo.com/), React, TypeScript, and Tailwind.

`SELECTORS.md` documents the Google Photos DOM selectors the extension depends
on — that file is the first place to look when Google ships a UI change and
something breaks.

## Contributing

Issues and pull requests welcome. For anything substantial, open an issue first
so we can talk through the approach.

## Support the project

Chorus is free and always will be — nothing is gated, and nothing ever will be.
If it saved you an afternoon of clicking, you can
[buy me a momo](https://buymemomo.com/aarohan). Entirely optional.

---

Chorus is an independent open-source project. It is not affiliated with,
endorsed by, or sponsored by Google LLC. "Google Photos" is a trademark of
Google LLC.

Licensed under the [MIT License](LICENSE).
