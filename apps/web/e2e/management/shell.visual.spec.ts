import { expect, test } from "@playwright/test"

import { freezeClock } from "../support/clock"
import { signIn } from "../support/sign-in"

test("management shell", async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/program/calendar")
  await expect(
    page.getByRole("heading", { level: 1, name: "Ders programı" })
  ).toBeVisible()
  await expect(page).toHaveScreenshot("management-shell.png")
})
