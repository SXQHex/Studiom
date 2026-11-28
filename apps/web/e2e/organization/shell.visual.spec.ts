import { expect, test } from "@playwright/test"

import { freezeClock } from "../support/clock"
import { signIn } from "../support/sign-in"

test("organization shell", async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "organization")
  await page.goto("/organization/center/program/calendar")
  await expect(
    page.getByRole("heading", { level: 1, name: "Takvim" })
  ).toBeVisible()
  await expect(page).toHaveScreenshot("organization-shell.png")
})
