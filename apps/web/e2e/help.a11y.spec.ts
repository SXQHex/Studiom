import { expect, test } from "@playwright/test"

import { axeViolations } from "./support/axe"
import { signIn } from "./support/sign-in"

test("the help page has no WCAG 2.2 AA violations", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/help")
  await expect(
    page.getByRole("heading", { level: 1, name: "Yardım" })
  ).toBeVisible()
  await page.locator("[data-slot=accordion-trigger]").first().click()
  expect(await axeViolations(page)).toEqual([])
})
