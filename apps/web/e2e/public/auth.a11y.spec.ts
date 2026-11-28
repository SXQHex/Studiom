import { expect, test } from "@playwright/test"

import { authPages, openAuthPage } from "../support/auth-pages"
import { axeViolations } from "../support/axe"

test("sign in has no WCAG 2.2 AA violations", async ({ page }) => {
  await page.goto("/auth/login")
  await expect(
    page.getByRole("list", { name: "Örnek kullanıcılar" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test("sign up has no WCAG 2.2 AA violations", async ({ page }) => {
  await page.goto("/auth/signup")
  await expect(
    page.getByRole("button", { name: "Hesap oluştur" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

for (const target of authPages) {
  test(`${target.name} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await openAuthPage(page, target)
    expect(await axeViolations(page)).toEqual([])
  })
}
