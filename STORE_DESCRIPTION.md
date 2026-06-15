# Chrome Web Store — Listing Copy

Paste the **CWS copy** block verbatim into the Developer Dashboard "Detailed
description" field. Plain text only — no Markdown, no HTML. Limit 16,000 chars.

## Title (75 char limit)

```
Chorus — Bulk Photo Editor for Google Photos
```

## Short description (132 char limit)

```
Apply Google Photos' own enhance, filter, crop, rotate, description & revert to every photo you select. Open source.
```

(115 chars)

---

## CWS copy

```
Chorus — Bulk Photo Editor for Google Photos

Free. Open source. Runs entirely in your browser.

Google Photos edits one photo at a time. Open a photo, enhance it, go back,
open the next one, repeat. For three photos that's fine. For an album of 200
from a trip, it's an afternoon.

Chorus applies the edit once, to everything you selected.

Select your photos in Google Photos, click the Bulk button that appears in the
selection toolbar, and pick an action. Chorus then works through your selection
photo by photo while you watch the progress or go do something else.


WHAT YOU CAN DO

• Enhance — run Google Photos' one-tap auto-enhance across the whole selection

• Filter — pick a built-in look (Vivid, Playa, Honey, Isla, Desert, Warm and
  the rest) and apply it to every photo so a set looks like it belongs together

• Crop — set one aspect ratio across the selection: 1:1 square, 4:5 portrait,
  16:9 widescreen, 3:2, and others

• Rotate — rotate or flip every selected photo, for when a whole import came
  in sideways

• Description — write one caption and apply it across the selection, either
  replacing what's there or appending to it

• Revert — undo edits back to the original, across the whole selection


IT PICKS UP WHERE IT LEFT OFF

Long runs survive interruption. If Chrome restarts, the tab closes, or you
pause halfway through 400 photos, the job resumes from where it stopped when
you come back to Google Photos. You can pause and stop a run at any point.


HOW IT WORKS, AND WHY IT NEEDS THE DEBUGGER PERMISSION

Chorus doesn't have its own editor. It drives the one already built into
Google Photos, clicking through the same controls you would.

Google Photos' editor ignores simulated clicks from an extension, so the only
way to automate it is through Chrome's DevTools Protocol — which is what the
"debugger" permission is for, and why Chrome shows a "debugging this browser"
banner while a batch is running. The debugger attaches only to your Google
Photos tab, only while a batch you started is running, and detaches as soon as
it finishes.


YOUR PHOTOS NEVER LEAVE YOUR BROWSER

There is no server. There is no account. There are no analytics, and the
extension makes no network requests at all while it runs. Your photos are never
uploaded, copied, or transmitted anywhere — every edit happens through Google
Photos itself, in your own signed-in session.

The only data stored on your device is your theme preference and the state of
an in-progress batch, so it can resume.

You don't have to take our word for any of that. The complete source code is
public and you can read it, build it yourself, or fork it:
https://github.com/heyitsR1/chorus-google-photos


FREE, WITH NO LIMITS AND NO ACCOUNT

Chorus is released under the MIT license. There is no free tier, because there
is no paid tier — no photo caps, no subscription, no sign-in, no upsell inside
the extension. If it saves you time and you want to support the work, there's a
link in Settings, but nothing is gated behind it.


FREQUENTLY ASKED QUESTIONS

Does Google Photos have a bulk edit feature?
Not really. The editor is built around a single photo, and the editing options
disappear as soon as you select more than one. Chorus adds that missing step by
automating the editor across everything you've selected.

Can I apply the same filter to multiple Google Photos at once?
Yes. Select the photos, click Bulk, choose Filter, and pick a look such as
Vivid or Playa. It gets applied to every photo in the selection — the quickest
way to make an album feel consistent.

How do I auto-enhance multiple photos in Google Photos?
Select them, click Bulk, choose Enhance. Chorus opens each photo, applies
Google Photos' auto-enhance, saves, and moves on — the same result as doing it
by hand, minus the repetition.

Can I crop multiple photos to the same aspect ratio?
Yes. Choose Crop and pick a ratio — 1:1, 4:5, 16:9, 3:2 and more — and it's
applied across the selection. Handy for preparing a set of posts, listings, or
anything that needs matching dimensions.

Can I rotate a whole batch of photos at once?
Yes. Select everything that needs turning, choose Rotate, pick a direction.
No more opening each sideways photo one at a time.

What happens if Chrome crashes or I close the tab mid-batch?
Progress is saved as it goes. Come back to Google Photos and Chorus resumes the
batch from where it stopped.

How many photos can I edit?
As many as you like. There is no cap.

Is it really open source?
Yes, MIT licensed, source at github.com/heyitsR1/chorus-google-photos. Issues and
pull requests are welcome.

Does it work on mobile or in the Google Photos app?
No. Chorus is a Chrome extension and works on photos.google.com in desktop
Chrome. It can't run on mobile browsers or inside the Google Photos app.

Will it break when Google changes the Google Photos interface?
Probably, occasionally — Chorus depends on the structure of the Google Photos
page. When that happens, open an issue on GitHub and it gets fixed. The
selectors it relies on are documented in the repository.


────────────────────────────────────────
Chorus is an independent open-source project. It is not affiliated with,
endorsed by, or sponsored by Google LLC. "Google Photos" is a trademark of
Google LLC.
```

---

## Keyword coverage

Each FAQ question is phrased the way someone would actually type it into Google
or the Chrome Web Store search box; the answer then uses the natural form of the
same phrase once, in a sentence that earns it.

| Query targeted | Where it lands |
|---|---|
| "google photos bulk edit" / "bulk edit google photos" | Title, short description, FAQ Q1 |
| "batch edit google photos" | "across the selection" phrasing throughout |
| "apply same filter to multiple google photos" | FAQ Q2 |
| "auto enhance multiple google photos" | FAQ Q3 |
| "bulk crop google photos" / "crop multiple photos same size" | FAQ Q4 |
| "bulk rotate google photos" / "rotate multiple photos at once" | FAQ Q5 |
| "google photos edit all selected photos" | Feature list + FAQ |
| "google photos bulk edit free" / "open source" | Title-adjacent, "FREE, WITH NO LIMITS" section, FAQ Q8 |
| "resume batch google photos" | FAQ Q6 |
| "bulk photo editor mobile" | FAQ Q9 (defensive — prevents 1-star "doesn't work on my phone") |

## Notes

- The `debugger` permission is explained in the listing body on purpose. It's
  the scariest thing in the install dialog; addressing it before the user hits
  the prompt reduces both bounce and review friction.
- The mobile FAQ is defensive SEO. People search it, install on desktop
  expecting mobile support, and leave bad reviews when it isn't there.
- The Google disclaimer is required — it protects against the "implies Google
  affiliation" rejection reason.
