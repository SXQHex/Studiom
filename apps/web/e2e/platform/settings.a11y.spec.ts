import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the settings have no WCAG 2.2 AA violations", async ({ page }) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/system/settings")
  await expect(page.getByLabel("Deneme süresi (gün)")).toHaveValue("14")
  expect(await axeViolations(page)).toEqual([])
})
