const ONBOARDING_KEY = "bulkOnboardingDone"

export async function isOnboardingDone(): Promise<boolean> {
  const r = await chrome.storage.local.get(ONBOARDING_KEY)
  return !!r[ONBOARDING_KEY]
}

export async function markOnboardingDone(): Promise<void> {
  await chrome.storage.local.set({ [ONBOARDING_KEY]: true })
}
