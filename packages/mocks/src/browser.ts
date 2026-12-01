import { setupWorker } from "msw/browser"

import { createHandlers } from "./handlers"
import { setListSizes } from "./list-sizes"
import { scenarioFromUrl } from "./scenario"
import { generateDataset } from "./seed/generate"
import { createDb } from "./store"

const authKey = "studiom.mock.personId"
const verifiedKey = "studiom.mock.platformVerified"
/** Test-only list sizes the fidelity suite writes before the app starts (`list-sizes.ts`). */
const listSizesKey = "studiom.mock.listSizes"

function readListSizes(): Record<string, unknown> {
  try {
    const stored = sessionStorage.getItem(listSizesKey)
    const parsed: unknown = stored === null ? null : JSON.parse(stored)
    return typeof parsed === "object" && parsed !== null
      ? Object.fromEntries(Object.entries(parsed))
      : {}
  } catch {
    return {}
  }
}

/** Keeps the signed-in sample person for the tab; storage may be unavailable. */
const tabAuth = {
  get(): string | null {
    try {
      return sessionStorage.getItem(authKey)
    } catch {
      return null
    }
  },
  set(personId: string | null) {
    try {
      sessionStorage.removeItem(verifiedKey)
      if (personId === null) sessionStorage.removeItem(authKey)
      else sessionStorage.setItem(authKey, personId)
    } catch {
      // Without storage the sign-in lasts until the next reload.
    }
  },
  platformVerified(): boolean {
    try {
      return sessionStorage.getItem(verifiedKey) === "yes"
    } catch {
      return false
    }
  },
  verifyPlatform() {
    try {
      sessionStorage.setItem(verifiedKey, "yes")
    } catch {
      // Without storage the Platform shell asks again.
    }
  },
}

/**
 * Builds the mock world around the current time and starts the worker (ADR-007).
 * Data lives in memory: changes last until the page reloads, then the seed starts over.
 */
export async function startMockWorker() {
  const db = await createDb(generateDataset({ now: new Date() }))
  const listSizes = readListSizes()
  setListSizes((operation) => {
    const size = listSizes[operation]
    return typeof size === "number" ? size : null
  })
  const worker = setupWorker(
    ...createHandlers({
      db,
      scenario: () => scenarioFromUrl(globalThis.location.href),
      auth: tabAuth,
      now: () => new Date(),
    })
  )
  await worker.start({ onUnhandledFrame: "bypass", quiet: true })
}
