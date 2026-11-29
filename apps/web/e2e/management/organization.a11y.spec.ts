import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the team page has no WCAG 2.2 AA violations", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/organization/organizations/team")
  await expect(
    page.getByRole("heading", { level: 1, name: "Ekip", exact: true })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Merkez yöneticisi ata" }).click()
  await expect(page.locator('[data-slot="dialog-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})

test("an application sheet has no violations", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/organization/organizations/applications")
  await page.getByRole("row", { name: /Aslı Tunç/ }).click()
  await expect(page.locator('[data-slot="sheet-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})
