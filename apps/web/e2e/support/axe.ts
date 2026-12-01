import { AxeBuilder } from "@axe-core/playwright"
import { expect, type Page } from "@playwright/test"

/** WCAG 2.2 AA rule set (ADR-013). */
const wcag22aa = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]

/** Returns one readable line per violation, so an empty array means the page passes. */
export async function axeViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(wcag22aa).analyze()
  // The first nodes' selectors say where to look when a run fails only in CI.
  return result.violations.map(
    (v) =>
      `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(" "))
        .join(" | ")}`
  )
}

/**
 * A sheet fades in by a CSS transition that starts when `data-entering` goes;
 * contrast is only read right once the panel is fully opaque.
 */
export async function sheetSettled(page: Page): Promise<void> {
  await expect(page.locator("[data-entering]")).toHaveCount(0)
  await expect(page.locator("[data-slot='sheet-content']")).toHaveCSS(
    "opacity",
    "1"
  )
}

/** No overlay is still animating in or out: colours are read at their final values. */
export async function overlaysSettled(page: Page): Promise<void> {
  await expect(page.locator("[data-entering], [data-exiting]")).toHaveCount(0)
}
