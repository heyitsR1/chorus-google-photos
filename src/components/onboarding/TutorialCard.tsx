import React, { useState } from "react"
import {
  IconEnhance, IconFilter, IconCrop, IconRotate, IconDescription, IconRevert,
} from "../ActionPanel/icons"

const REPO_URL = "https://github.com/heyitsR1/chorus-google-photos"

const ACTIONS = [
  { icon: <IconEnhance />,     name: "Enhance",  note: "Runs straight away" },
  { icon: <IconFilter />,      name: "Filter",   note: "19 built-in looks" },
  { icon: <IconCrop />,        name: "Crop",     note: "9 aspect ratios" },
  { icon: <IconRotate />,      name: "Rotate",   note: "Turn or flip" },
  { icon: <IconDescription />, name: "Describe", note: "One caption, many photos" },
  { icon: <IconRevert />,      name: "Revert",   note: "Back to the original" },
]

const STEPS = [
  {
    n: "01",
    title: "Select your photos",
    body: "Click a photo, then shift-click another to grab everything in between. The Bulk Edit button appears in the toolbar as soon as one photo is selected.",
  },
  {
    n: "02",
    title: "Pick an action",
    body: "Six actions, laid out in a row. Enhance fires immediately; the others open their options underneath so you can choose a look, a ratio or a direction first.",
  },
  {
    n: "03",
    title: "Walk away",
    body: "A progress card sits at the top of the screen. Pause or stop it whenever. If Chrome restarts mid-run, it picks up where it left off.",
  },
]

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="border-3 border-line bg-surface p-5 shadow-brut">{children}</div>
}

interface Props {
  onDone: () => void
}

export function TutorialCard({ onDone }: Props) {
  const [page, setPage] = useState(0)

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end justify-between gap-4 border-b-3 border-line pb-4">
        <div>
          <h2 className="bulk-label text-[26px] leading-none text-ink">Chorus</h2>
          <p className="mt-2 text-[13px] font-bold text-ink-soft">
            Bulk photo editing for Google Photos
          </p>
        </div>
        <span className="bulk-label border-3 border-line bg-accent px-2 py-1 text-[10px] text-accent-ink">
          Free · MIT
        </span>
      </header>

      {page === 0 && (
        <>
          <Panel>
            <p className="text-[14px] font-bold leading-relaxed text-ink">
              Google Photos edits one photo at a time. Chorus applies the edit
              once, to everything you selected — by driving Google Photos' own
              editor, in your browser.
            </p>
            <p className="mt-3 text-[12.5px] font-semibold leading-relaxed text-ink-soft">
              Nothing is uploaded. There is no server, no account, and no limit
              on how many photos a batch can cover.
            </p>
          </Panel>

          <div>
            <p className="bulk-label mb-2.5 text-[10px] text-ink-soft">What you get</p>
            <div className="grid grid-cols-3 gap-2.5">
              {ACTIONS.map((a) => (
                <div key={a.name} className="border-3 border-line bg-surface p-3 shadow-brut-sm">
                  <span className="text-ink [&>svg]:h-5 [&>svg]:w-5">{a.icon}</span>
                  <p className="bulk-label mt-2 text-[11px] text-ink">{a.name}</p>
                  <p className="mt-0.5 text-[10px] font-semibold leading-tight text-ink-soft">
                    {a.note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {page === 1 && (
        <div className="flex flex-col gap-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-4 border-3 border-line bg-surface p-4 shadow-brut-sm">
              <span className="bulk-label shrink-0 text-[20px] leading-none text-accent">{s.n}</span>
              <div>
                <p className="bulk-label text-[13px] text-ink">{s.title}</p>
                <p className="mt-1.5 text-[12.5px] font-semibold leading-relaxed text-ink-soft">
                  {s.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {page === 2 && (
        <>
          <Panel>
            <p className="bulk-label text-[13px] text-ink">One thing worth knowing</p>
            <p className="mt-2.5 text-[12.5px] font-semibold leading-relaxed text-ink-soft">
              While a batch runs, Chrome shows a{" "}
              <span className="text-ink">"debugging this browser"</span> banner.
              That's expected. Google Photos' editor ignores clicks an extension
              fakes, so the only way to automate it is Chrome's DevTools
              Protocol — which is what triggers the banner.
            </p>
            <p className="mt-2.5 text-[12.5px] font-semibold leading-relaxed text-ink-soft">
              It attaches only to your Google Photos tab, only while a batch you
              started is running, and detaches the moment it finishes.
            </p>
          </Panel>

          <Panel>
            <p className="bulk-label text-[13px] text-ink">Read the code</p>
            <p className="mt-2.5 text-[12.5px] font-semibold leading-relaxed text-ink-soft">
              Every claim above is checkable — Chorus is open source under the
              MIT licence.
            </p>
            <button
              onClick={() => chrome.runtime.sendMessage({ type: "open-tab", url: REPO_URL })}
              className="bulk-label mt-3 border-3 border-line bg-surface px-3 py-2 text-[11px] text-ink shadow-brut-sm transition-transform duration-75 hover:bg-sunken active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              github ↗
            </button>
          </Panel>
        </>
      )}

      <footer className="flex items-center gap-3 border-t-3 border-line pt-4">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 border-3 border-line ${i === page ? "bg-accent" : "bg-surface"}`}
            />
          ))}
        </div>

        <div className="ml-auto flex gap-2.5">
          {page > 0 && (
            <button
              onClick={() => setPage((p) => p - 1)}
              className="bulk-label border-3 border-line bg-surface px-4 py-2.5 text-[11px] text-ink shadow-brut-sm transition-transform duration-75 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              Back
            </button>
          )}
          <button
            onClick={() => (page < 2 ? setPage((p) => p + 1) : onDone())}
            className="bulk-label border-3 border-line bg-accent px-5 py-2.5 text-[11px] text-accent-ink shadow-brut transition-transform duration-75 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
          >
            {page < 2 ? "Next" : "Start editing"}
          </button>
        </div>
      </footer>
    </div>
  )
}
