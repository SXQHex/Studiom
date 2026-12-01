import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { signIn } from "../support/sign-in"

const manager = "Business org. yöneticisi (Örnek Dans Stüdyosu)"

for (const [path, title] of [
  ["oversight/exceptions", "İstisnalar"],
  ["oversight/reports", "Raporlar"],
  ["oversight/audit", "Denetim"],
  ["oversight/finance", "Finans"],
  ["oversight/bookings", "Rezervasyonlar"],
] as const) {
  test(`${title} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await signIn(page, manager, "management")
    await page.goto(`/management/organization/${path}`)
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true })
    ).toBeVisible()
    await expect(page.locator('[data-slot="loading-state"]')).toHaveCount(0)
    expect(await axeViolations(page)).toEqual([])
  })
}

test("the package sheet has no violations", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/organization/definitions/packages")
  await page.getByRole("row", { name: /Reformer 10'lu/ }).click()
  await expect(page.locator('[data-slot="sheet-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})
