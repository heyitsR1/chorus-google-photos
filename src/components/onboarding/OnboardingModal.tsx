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
        className="w-full max-w-lg overflow-y-auto border-3 border-line bg-paper p-6 shadow-brut-lg"
        style={{ maxHeight: "90vh" }}
      >
        <TutorialCard onDone={handleDone} />
      </div>
    </div>
  )
}
