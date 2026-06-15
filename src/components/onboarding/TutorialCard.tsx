import React from "react"

const STEPS = [
  {
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.5 14v7M14 17.5h7" />
      </svg>
    ),
    title: "Select 2+ photos",
    desc: "Click photos to select them. Shift-click the last photo for a quick range selection.",
  },
  {
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: "Click Bulk, pick an action",
    desc: "The Bulk button appears in the toolbar. Choose enhance, filter, crop, rotate, or describe.",
  },
  {
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: "Walk away while it runs",
    desc: "Bulk handles each photo one by one. You'll see a progress bar at the top of the screen.",
  },
]

interface Props {
  onDone: () => void
}

export function TutorialCard({ onDone }: Props) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="text-center">
        <h2 className="text-[20px] font-semibold text-text-primary">Bulk edit in 3 steps</h2>
        <p className="text-[13px] text-text-secondary mt-1">It only takes seconds to set up.</p>
      </div>

      <div className="flex flex-col gap-3 w-full">
        {STEPS.map((step, i) => (
          <div
            key={i}
            className="flex items-start gap-4 p-4 rounded-2xl bg-fill/5 border border-panel-border"
          >
            <div className="shrink-0 text-accent mt-0.5">{step.icon}</div>
            <div>
              <p className="text-[14px] font-medium text-text-primary mb-1">
                <span className="text-text-secondary/60 font-normal mr-1.5">{i + 1}.</span>
                {step.title}
              </p>
              <p className="text-[12px] text-text-secondary leading-relaxed">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="w-full pt-1">
        <button
          onClick={onDone}
          className="w-full py-3 rounded-xl bg-accent text-accent-dark font-medium text-[14px] hover:brightness-110 transition-all active:scale-[0.98]"
        >
          Let's bulk →
        </button>
        <p className="text-center text-[11px] text-text-secondary mt-2.5">
          You can access settings anytime from the Bulk panel.
        </p>
      </div>
    </div>
  )
}
