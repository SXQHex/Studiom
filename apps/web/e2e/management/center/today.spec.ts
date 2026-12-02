import { expect, test } from "@playwright/test"

import { dateField } from "../../support/fields"
import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

// The sample data is drawn around "now"; a fixed clock keeps the day the same.
test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/today/today")
})

test("today lists the day's classes around a line at the current time", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 1, name: "Bugünün programı" })
  ).toBeVisible()
  await expect(page.getByText("Çarşamba, 4 Kasım")).toBeVisible()
  const day = page.getByRole("list", { name: "Bugünün dersleri" })
  await expect(day.getByRole("listitem", { name: "Şu an 14:20" })).toBeVisible()
  await expect(day.getByRole("heading", { level: 3 })).toHaveCount(4)
  // The next class sits beside the timeline with who is coming.
  const next = page.getByRole("complementary", { name: "Sıradaki ders" })
  await expect(
    next.getByRole("heading", { level: 2, name: "Salsa" })
  ).toBeVisible()
  await expect(next.getByText("20 / 24, 4 yer boş")).toBeVisible()
})

test("the next class opens its session and its attendance", async ({
  page,
}) => {
  const next = page.getByRole("complementary", { name: "Sıradaki ders" })
  await next.getByRole("link", { name: "Seansı aç" }).click()
  await expect(page).toHaveURL(/\/program\/sessions\//)
  await page.goBack()
  await next.getByRole("button", { name: "Yoklamayı aç" }).click()
  await expect(page).toHaveURL(/\/program\/sessions\//)
})

test("the add button opens the new session form for today", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Ders ekle" }).click()
  const dialog = page.getByRole("dialog", { name: "Yeni seans" })
  await expect(dialog).toBeVisible()
  await expect(dateField(dialog, "Tarih")).toContainText("04.11.2026")
  await dialog.getByRole("button", { name: "Vazgeç" }).click()
  await expect(dialog).toBeHidden()
})
