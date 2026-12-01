import { test } from "@playwright/test"

import {
  expectSamePixels,
  expectSameStructure,
  openTargetSide,
  type Side,
} from "./fidelity"
import { fidelityPages } from "./pages"

/**
 * The suite measured against itself: a target page compared with the same target page must
 * pass both gates on every profile. Keeps the harness honest while few pages are guarded.
 */
const calibrated = ["uyeler", "hesap", "denetim", "m-dersler"]

for (const view of calibrated) {
  const entry = fidelityPages.find((p) => p.view === view)
  if (!entry) throw new Error(`No fidelity page ${view}`)

  test(`calibration ${view}`, async ({ page, context }, info) => {
    const target = await openTargetSide(page, entry)
    const other = await openTargetSide(await context.newPage(), entry)
    // The second tab plays the app, with the target's selectors.
    const mirror: Side = { ...other, select: target.select }
    await expectSameStructure(target, mirror, entry)
    await expectSamePixels(target, mirror, entry, info)
  })
}
