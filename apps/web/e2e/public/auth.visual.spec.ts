import { expect, test } from "@playwright/test"

import { authPages, openAuthPage } from "../support/auth-pages"
import { freezeClock } from "../support/clock"

test("sign in", async ({ page }) => {
  await freezeClock(page)
  await page.goto("/auth/login")
  await expect(
    page.getByRole("list", { name: "Örnek kullanıcılar" })
  ).toBeVisible()
  await expect(page).toHaveScreenshot("sign-in.png")
})

test("sign up", async ({ page }) => {
  await freezeClock(page)
  await page.goto("/auth/signup")
  await expect(
    page.getByRole("button", { name: "Hesap oluştur" })
  ).toBeVisible()
  await expect(page).toHaveScreenshot("sign-up.png")
})

for (const target of authPages) {
  test(target.name, async ({ page }) => {
    await freezeClock(page)
    await openAuthPage(page, target)
    await expect(page).toHaveScreenshot(`${target.name}.png`)
  })
}
