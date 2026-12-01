import { test } from "@playwright/test"

import {
  expectSamePixels,
  expectSameStructure,
  openAppSide,
  openTargetSide,
} from "./fidelity"
import { fidelityPages, type FidelityPage } from "./pages"

/**
 * Target fidelity (ADR-030): every target page against its app page, on each of the four
 * profiles (ADR-009). Guarded pages run in CI; the rest are skipped until their own fix work
 * turns the guard on. `FIDELITY_PAGES=uyeler,seans` runs the named pages whatever their guard,
 * to see how far a page is from its target while it is being fixed; `FIDELITY_PAGES=all` runs
 * every drawn page.
 */
const asked = new Set(
  (process.env["FIDELITY_PAGES"] ?? "").split(",").filter(Boolean)
)

/** Why a gate does not run for a page, or null when it runs. */
function skipReason(entry: FidelityPage, gate: "structure" | "pixels") {
  if (!entry.app) return "not drawn in the app yet"
  if (asked.has(entry.view) || asked.has("all")) return null
  if (entry.guard === "none") return "not guarded yet"
  if (gate === "pixels" && entry.guard !== "all")
    return "only the structure is guarded"
  return null
}

for (const entry of fidelityPages) {
  test.describe(entry.view, () => {
    test("structure", async ({ page, context }) => {
      const reason = skipReason(entry, "structure")
      test.skip(reason !== null, reason ?? "")
      const target = await openTargetSide(await context.newPage(), entry)
      const app = await openAppSide(page, entry, target)
      await expectSameStructure(target, app, entry)
    })

    test("pixels", async ({ page, context }, info) => {
      const reason = skipReason(entry, "pixels")
      test.skip(reason !== null, reason ?? "")
      const target = await openTargetSide(await context.newPage(), entry)
      const app = await openAppSide(page, entry, target)
      await expectSamePixels(target, app, entry, info)
    })
  })
}
