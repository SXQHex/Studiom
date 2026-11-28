import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"

test("sign in has no WCAG 2.2 AA violations", async ({ page }) => {
  await page.goto("/auth/login")
  await expect(
    page.getByRole("list", { name: "Örnek kullanıcılar" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test("sign up and its errors have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await page.goto("/auth/signup")
  const submit = page.getByRole("button", { name: "Hesap oluştur" })
  await expect(submit).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await submit.click()
  await expect(
    page.getByText("Devam etmek için kabul etmelisin.")
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})
