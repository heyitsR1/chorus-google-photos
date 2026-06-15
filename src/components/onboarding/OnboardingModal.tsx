import React from "react"
import { TutorialCard } from "./TutorialCard"
import { markOnboardingDone } from "../../lib/storage"

interface Props {
  onDone: () => void
}

export function OnboardingModal({ onDone }: Props) {
  const handleDone = async () => {
    await markOnboardingDone()
    onDone()
  }

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 2147483646, backdropFilter: "blur(4px)" }}
      className="flex items-center justify-center bg-black/60 p-4"
    >
      <div
        className="w-full max-w-md bg-panel-bg rounded-3xl shadow-2xl border border-panel-border p-6 overflow-y-auto"
        style={{ maxHeight: "90vh" }}
      >
        <TutorialCard onDone={handleDone} />
      </div>
    </div>
  )
}
