import { expect, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

// The sample data is drawn around "now"; a fixed clock keeps the day the same.
test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/today/today")
})

test("today lists the day's sessions around a line at the current time", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 1, name: "Bugün" })
  ).toBeVisible()
  await expect(page.getByText("4 Kasım Çarşamba")).toBeVisible()
  const day = page.getByRole("list", { name: "Bugünün seansları" })
  await expect(day.getByRole("listitem", { name: "Şu an 14:20" })).toBeVisible()
  await expect(day.getByRole("heading", { level: 3 })).toHaveCount(4)
  // The next session sits beside the timeline with who is coming.
  await expect(
    page.getByRole("heading", { level: 2, name: "Salsa" })
  ).toBeVisible()
  await expect(page.getByText("20 / 24, 4 yer boş")).toBeVisible()
})

test("the waiting work leads to the page that clears it", async ({ page }) => {
  await page
    .getByRole("link", { name: /yoklaması bekliyor/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/program\/sessions\//)
  await expect(page.getByRole("tab", { name: "Yoklama" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await page.goBack()
  await page
    .getByRole("link", { name: "2 özel seans talebi yanıt bekliyor" })
    .click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Özel seans talepleri" })
  ).toBeVisible()
  await page.goBack()
  await page.getByRole("link", { name: /okunmamış ileti/ }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Gelen kutusu" })
  ).toBeVisible()
})

test("the add button opens the new session form for today", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Seans ekle" }).click()
  const dialog = page.getByRole("dialog", { name: "Yeni seans" })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel("Tarih", { exact: true })).toHaveValue(
    "2026-11-04"
  )
  await dialog.getByRole("button", { name: "Vazgeç" }).click()
  await expect(dialog).toBeHidden()
})
