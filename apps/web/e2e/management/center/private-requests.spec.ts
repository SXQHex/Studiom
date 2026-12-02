import { expect, type Page, test } from "@playwright/test"

import { dateField, pick, setDate } from "../../support/fields"
import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

/** Moda's private lesson requests, as the target lists them (target `talepler`). */
test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/privateRequests")
  await expect(
    page.getByRole("heading", { level: 1, name: "Özel ders talepleri" })
  ).toBeVisible()
})

const table = (page: Page) =>
  page.getByRole("grid", { name: "Özel ders talepleri" })
const rows = (page: Page) =>
  table(page)
    .getByRole("row")
    .filter({ has: page.getByRole("gridcell") })
const notice = (page: Page, text: string) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible()

test("the list counts the requests and filters them by state", async ({
  page,
}) => {
  await expect(page.getByText("karar bekliyor")).toBeVisible()
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).first()).toContainText("Selin Aksoy")
  await expect(rows(page).first()).toContainText("8 derslik paket, 5 hak kaldı")
  await expect(rows(page).first()).toContainText("Cum 6 Kas")
  await expect(rows(page).first()).toContainText("16:00 - 17:00")
  await expect(page.getByText("3 talep gösteriliyor")).toBeVisible()

  const filter = page.getByRole("group", { name: "Durum" })
  await filter.getByRole("button", { name: "Alternatif önerildi" }).click()
  await expect(
    filter.getByRole("button", { name: "Alternatif önerildi" })
  ).toHaveAttribute("aria-pressed", "true")
  await expect(rows(page)).toHaveCount(2)
  await filter.getByRole("button", { name: "Sonuçlanan" }).click()
  await expect(rows(page)).toHaveCount(4)
  await filter.getByRole("button", { name: "Tümü" }).click()
  await expect(rows(page)).toHaveCount(9)
})

test("a request with every check clear is accepted and makes the lesson", async ({
  page,
}) => {
  await rows(page).filter({ hasText: "Selin Aksoy" }).click()
  const sheet = page.getByRole("dialog", {
    name: "Selin Aksoy özel ders talebi",
  })
  await expect(sheet).toContainText("Tango figürleri için bire bir ders")
  await expect(sheet).toContainText("Deniz Y. bu saatte boş.")
  await sheet.getByRole("button", { name: "Onayla", exact: true }).click()
  const accept = page.getByRole("dialog", { name: "Talebi onayla" })
  await expect(accept).toContainText("1 ders ayrılır")
  await accept.getByRole("button", { name: "Onayla ve seans oluştur" }).click()
  await notice(page, "Talep onaylandı, seans oluşturuldu")
  await expect(rows(page)).toHaveCount(2)
  await expect(page.getByText("3 talep gösteriliyor")).toBeHidden()
})

test("a request the teacher cannot take cannot be accepted", async ({
  page,
}) => {
  await rows(page).filter({ hasText: "Derya Sönmez" }).click()
  const sheet = page.getByRole("dialog", {
    name: "Derya Sönmez özel ders talebi",
  })
  await expect(sheet).toContainText(
    "Deniz Y. bu saatte uygun değil (uygunluk 10:00 - 18:00)."
  )
  await expect(sheet).toContainText(
    "Onaylanamıyor: eğitmen engeli var. Alternatif öner ya da reddet."
  )
  await expect(
    sheet.getByRole("button", { name: "Onayla", exact: true })
  ).toBeDisabled()
})

test("a request is answered with another time", async ({ page }) => {
  await rows(page).filter({ hasText: "Derya Sönmez" }).click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Alternatif öner", exact: true })
    .click()
  const sheet = page.getByRole("dialog", { name: "Alternatif öner" })
  await pick(sheet, /Başlangıç.*/, "15:00")
  await expect(sheet).toContainText(
    "Üye 07.11.2026 15:00 - 16:00 önerisini görür."
  )
  await setDate(dateField(sheet, "Gün"), "2026-11-04")
  await expect(sheet).toContainText("Geçmiş bir gün seçilemez.")
  await expect(
    sheet.getByRole("button", { name: "Alternatifi gönder" })
  ).toBeDisabled()
  await setDate(dateField(sheet, "Gün"), "2026-11-07")
  await sheet.getByRole("button", { name: "Alternatifi gönder" }).click()
  await notice(page, "Alternatif üyeye gönderildi")
  await expect(rows(page)).toHaveCount(2)
})

test("a request is declined with a reason", async ({ page }) => {
  await rows(page).filter({ hasText: "Kerem Zorlu" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Reddet" }).click()
  const sheet = page.getByRole("dialog", { name: "Talebi reddet" })
  const send = sheet.getByRole("button", { name: "Reddi gönder" })
  await expect(send).toBeDisabled()
  await expect(sheet.getByLabel("Ret gerekçesi")).toBeFocused()
  await sheet.getByLabel("Ret gerekçesi").fill("Eğitmen o gün izinli")
  await send.click()
  await notice(page, "Talep reddedildi, üyeye iletildi")
  await page
    .getByRole("group", { name: "Durum" })
    .getByRole("button", { name: "Sonuçlanan" })
    .click()
  await rows(page).filter({ hasText: "Kerem Zorlu" }).click()
  await expect(page.getByRole("dialog")).toContainText(
    "Reddedildi: Eğitmen o gün izinli"
  )
})
