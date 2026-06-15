# Chrome Web Store Submission — Chorus

Everything needed for the Developer Dashboard. Listing prose lives in
`STORE_DESCRIPTION.md`; this file covers the dashboard fields, permission
justifications, and assets.

---

## Pre-submission checklist

- [ ] Add a sponsor/support link (GitHub Sponsors, Ko-fi, Buy Me a Coffee) and
      wire it into `SettingsView.tsx` + README.
- [ ] Publish a privacy policy at a stable URL. GitHub Pages or a
      `PRIVACY.md` in the repo is fine — CWS just needs a reachable link.
- [ ] `pnpm build` clean, then zip `build/chrome-mv3-prod`.
- [ ] After first upload CWS assigns a permanent extension ID — nothing in the
      code depends on it, but note it for the reviews link if one is added later.

### Already in good shape

- Narrow host permission (`https://photos.google.com/*` only).
- No remote code execution — `cdpEval` only runs locally-constructed
  expressions, never fetches or evals remote script. Satisfies MV3's no-remote-code rule.
- No analytics, no runtime network calls, no account. All state in
  `chrome.storage.local`.
- 512×512 source icon present; Plasmo generates 16/32/48/64/128.

---

## Dashboard fields

**Title**
```
Chorus — Bulk Photo Editor for Google Photos
```

The CWS Branding Guidelines discourage titles that lead with "Google" in a way
implying affiliation. Leading with the brand token and using "for Google Photos"
as a compatibility suffix is the safe pattern, paired with the disclaimer at the
bottom of the detailed description.

**Short description / Detailed description** — see `STORE_DESCRIPTION.md`.

**Category:** Productivity
**Language:** English (United States)

---

## Permission justifications

**`debugger`**
> Chorus automates Google Photos' own editing interface on the user's behalf.
> Google Photos' editor only responds to trusted, hardware-level input events;
> synthetic DOM events dispatched from a content script (`isTrusted=false`) are
> ignored by it. The Debugger API's `Input.dispatchMouseEvent` and
> `Input.dispatchKeyEvent` commands are the only available way to generate
> trusted-equivalent input, so the extension can click through the existing
> enhance / filter / crop / rotate / description / revert controls across a
> multi-photo selection — the same actions the user would perform by hand,
> applied across their selection.
>
> The debugger is attached only to the active photos.google.com tab, only while
> a batch the user explicitly started is running, and is detached immediately
> when the batch finishes, is paused, or errors. Chrome's "debugging this
> browser" banner is visible for the entire duration. No other site or tab is
> ever debugged, and no data read via the debugger is transmitted anywhere.

**`activeTab`**
> Used to identify the user's current Google Photos tab so the extension can
> read its selection state and run the requested batch in that tab.

**`storage`**
> Used to store the user's theme preference, a first-run onboarding flag, and
> in-progress batch state via `chrome.storage.local`, so a long batch survives
> page reloads (each edit reloads the Google Photos page) and service-worker
> restarts. Nothing is synced or transmitted.

**`host_permissions: https://photos.google.com/*`**
> Required so the content script can add the Bulk action to Google Photos'
> selection toolbar, and so the background service worker can attach the
> debugger and send commands to that tab. No other site is accessed.

---

## Single purpose description

> Chorus adds a Bulk action to Google Photos' multi-select toolbar, letting
> users apply Google Photos' own enhance, filter, crop, rotate, description and
> revert actions to every selected photo in one step instead of one photo at a
> time.

---

## Data usage disclosure

The extension makes no network requests at runtime and stores nothing off-device.

- Personally identifiable information — **not collected**
- Health information — **not collected**
- Financial and payment information — **not collected**
- Authentication information — **not collected**
- Personal communications — **not collected**
- Location — **not collected**
- Web history — **not collected**
- User activity — **not collected**
- Website content — **collected, processed locally, never transmitted.**
  Describe as: "The extension reads the Google Photos page DOM to locate the
  user's photo selection and the editor controls. This never leaves the browser."

Certifications to check:
- [ ] I do not sell or transfer user data to third parties outside of approved use cases
- [ ] I do not use or transfer user data for purposes unrelated to the item's single purpose
- [ ] I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** _(fill in — GitHub Pages or repo `PRIVACY.md`)_
**Support:** GitHub Issues — `https://github.com/heyitsR1/chorus-google-photos/issues`

---

## Assets

**Screenshots** — 1280×800 or 640×400, PNG/JPEG, no alpha, up to 5. Capture
these from the real extension rather than generating them; genuine screenshots
convert better and can't be mistaken for anyone else's marketing.

1. The panel open over a Google Photos grid with photos selected, main menu visible
2. Filter view with the look grid, one selected
3. Progress widget mid-batch ("Enhancing 14 of 50") over a dimmed grid
4. Crop view with the ratio list
5. Done card after a completed run

**Small promo tile — 440×128** and **Marquee — 1400×560** (marquee only needed
for featured placement). Build these around the Chorus name and your own icon
and accent color — not a generic "bulk edit" banner.

---

## After publishing

Save a copy of the listing text and screenshots with a timestamp. If the listing
is ever the subject of a complaint or a coordinated review campaign, having a
dated record of your own materials is what makes it straightforward to answer.

Coordinated or paid review campaigns violate the Chrome Web Store's Spam and
Placement policy; they're reportable through the "Report abuse" link on the
listing page and through the Developer Dashboard's support form.
