import { expect, test, type Locator, type Page } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { isPhone, signIn } from "../../support/sign-in"

const session = (page: Page, name: RegExp) =>
  page.getByRole("button", { name }).filter({ visible: true })

/** Drags a session down by its own height: one hour for an hour long one. */
async function dragDown(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error("The session is not on screen")
  await page.mouse.move(box.x + box.width / 2, box.y + 8)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 5 })
  await page.mouse.move(box.x + box.width / 2, box.y + 8 + box.height, {
    steps: 10,
  })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/program/calendar")
  await expect(
    page.getByRole("heading", { level: 1, name: "Takvim" })
  ).toBeVisible()
})

test("a desktop opens on the week, a phone on the day", async ({ page }) => {
  const range = page.getByText(
    isPhone(page) ? "4 Kasım Çarşamba" : "2 Kas – 8 Kas 2026"
  )
  await expect(range).toBeVisible()
  await page
    .getByRole("radio", { name: isPhone(page) ? "Hafta" : "Gün" })
    .click()
  await expect(
    page.getByText(isPhone(page) ? "2 Kas – 8 Kas 2026" : "4 Kasım Çarşamba")
  ).toBeVisible()
  await page.getByRole("button", { name: "Sonraki" }).click()
  await page.getByRole("button", { name: "Bugün" }).click()
  await expect(range).toBeHidden()
})

test("the room and instructor filters narrow the grid", async ({ page }) => {
  await page.getByRole("radio", { name: "Gün" }).click()
  await expect(session(page, /Bachata/)).toHaveCount(1)
  await page.getByRole("button", { name: /Salon$/ }).click()
  await page.getByRole("option", { name: "Salon A" }).click()
  await expect(session(page, /Bachata/)).toHaveCount(0)
  await expect(session(page, /Salsa/)).toHaveCount(1)
  await page.getByRole("button", { name: /Salon$/ }).click()
  await page.getByRole("option", { name: "Tüm salonlar" }).click()
  await page.getByRole("button", { name: /Eğitmen$/ }).click()
  await page.getByRole("option", { name: "Elif Kaya" }).click()
  await expect(session(page, /Bachata/)).toHaveCount(1)
  await expect(session(page, /Salsa/)).toHaveCount(0)
})

test("a session opens its detail page", async ({ page }) => {
  await page.getByRole("radio", { name: "Gün" }).click()
  await session(page, /Salsa/).click()
  await expect(page).toHaveURL(/\/program\/sessions\/ses_/)
  await expect(
    page.getByRole("heading", { level: 1, name: "Salsa" })
  ).toBeVisible()
  await page.getByRole("link", { name: "Takvim" }).first().click()
  await expect(page).toHaveURL(/\/program\/calendar$/)
})

test("a dragged session stays a draft until it is saved", async ({ page }) => {
  test.skip(isPhone(page), "Dragging is checked with a mouse")
  await page.getByRole("radio", { name: "Gün" }).click()
  const bachata = session(page, /19:30–20:30 Bachata/)
  await dragDown(page, bachata)
  const bar = page.getByRole("region", { name: "Kaydedilmemiş değişiklikler" })
  await expect(bar).toContainText("1 seans değişti, henüz kaydedilmedi.")
  await expect(session(page, /Taslak/)).toHaveCount(1)

  await bar.getByRole("button", { name: "Geri al" }).click()
  await expect(bar).toBeHidden()
  await expect(session(page, /19:30–20:30 Bachata/)).toBeVisible()

  await dragDown(page, bachata)
  await bar.getByRole("button", { name: "Kaydet" }).click()
  await expect(bar).toBeHidden()
  await expect(session(page, /20:30–21:30 Bachata/)).toBeVisible()
  await expect(session(page, /Taslak/)).toHaveCount(0)
})
