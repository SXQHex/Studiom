import { expect, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

const pages = [
  ["today/today", "Bugünün programı", "center-today.png"],
  [
    "program/sessions/ses_kadikoy_0024",
    "Reformer pilates",
    "center-session.png",
  ],
  ["program/privateRequests", "Özel seans talepleri", "center-requests.png"],
  ["people/inbox", "Gelen kutusu", "center-inbox.png"],
] as const

for (const [path, heading, file] of pages) {
  test(`center ${heading}`, async ({ page }) => {
    await freezeClock(page)
    await signIn(page, "Pro sahibi (Ritim)", "management")
    await page.goto(`/management/center/${path}`)
    await expect(
      page.getByRole("heading", { level: 1, name: heading })
    ).toBeVisible()
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
    await expect(page).toHaveScreenshot(file)
  })
}
