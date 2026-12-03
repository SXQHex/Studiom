import { expect, type Page, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { isPhone, signIn } from "../../support/sign-in"

/**
 * The center's members (target `uyeler`): the frozen "now" is the target's Wednesday,
 * so the periods, the next classes and the debts read as the target shows them.
 */
test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/people/members")
  await expect(
    page.getByRole("heading", { level: 1, name: "Üyeler" })
  ).toBeVisible()
})

const table = (page: Page) => page.getByRole("grid", { name: "Üyeler" })
const rows = (page: Page) =>
  table(page)
    .getByRole("row")
    .filter({ has: page.getByRole("gridcell") })
const row = (page: Page, name: string) =>
  rows(page).filter({ hasText: name }).first()
const notice = (page: Page, text: string) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible()

test("the list shows each member's state, credit, next class and debt", async ({
  page,
}) => {
  await expect(rows(page)).toHaveCount(15)
  await expect(row(page, "Cem Demir")).toContainText("cem.demir@ornek.test")
  await expect(row(page, "Cem Demir")).toContainText("Aktif")
  await expect(row(page, "Cem Demir")).toContainText("Süreli, 30 Kas'a kadar")
  await expect(row(page, "Cem Demir")).toContainText("Çar 14:30")
  await expect(row(page, "Selin Aksoy")).toContainText("5 / 8")
  await expect(row(page, "Onur Çelik")).toContainText("Az kaldı")
  await expect(row(page, "Kerem Zorlu")).toContainText("₺450")
  await expect(row(page, "Aylin Polat")).toContainText("Pasif")
  await expect(row(page, "Emre Vural")).toContainText("Süresi doldu")
  // A manager entered three members twice; Kişileri birleştir counts them.
  await expect(rows(page).last()).toContainText("Merve Tan")
  await expect(rows(page).nth(12)).toContainText("Selin Aksoy")
  await expect(rows(page).nth(12)).toContainText("0 / 1")
  await expect(rows(page).nth(13)).toContainText("₺150")
  await expect(
    page.getByRole("link", { name: "Kişileri birleştir 3" })
  ).toBeVisible()
  await expect(
    page.getByText(/^15 üye gösteriliyor, \d+ \/ \d+ aktif$/)
  ).toBeVisible()
})

test("the state filter and the search narrow the list, and clearing restores it", async ({
  page,
}) => {
  const state = page.getByRole("group", { name: "Durum" })
  await state.getByRole("button", { name: "Pasif" }).click()
  await expect(rows(page)).toHaveCount(5)
  await state.getByRole("button", { name: "Aktif" }).click()
  await expect(rows(page)).toHaveCount(10)
  await page.getByRole("textbox", { name: "Üye ara" }).fill("zzz")
  await expect(page.getByText("Bu filtreye uyan üye yok")).toBeVisible()
  await page.getByRole("button", { name: "Filtreleri temizle" }).click()
  await expect(rows(page)).toHaveCount(15)
})

test("a row is summed up beside the list, or opens the profile on a narrow screen", async ({
  page,
}) => {
  if (isPhone(page)) {
    await row(page, "Kerem Zorlu").click()
    await expect(
      page.getByRole("heading", { level: 1, name: "Kerem Zorlu" })
    ).toBeVisible()
    return
  }
  const summary = page.getByRole("complementary", { name: "Üye özeti" })
  // Like the target, the desk opens on the second member.
  await expect(
    summary.getByRole("heading", { name: "Selin Aksoy" })
  ).toBeVisible()
  await expect(summary).toContainText("8 derslik paket, 5 hak kaldı")
  await row(page, "Kerem Zorlu").click()
  await expect(row(page, "Kerem Zorlu")).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await expect(
    summary.getByRole("heading", { name: "Kerem Zorlu" })
  ).toBeVisible()
  await expect(summary).toContainText("₺450")
  await summary.getByRole("link", { name: "Profili aç" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Kerem Zorlu" })
  ).toBeVisible()
})

test("a member is invited by e-mail and joins the list", async ({ page }) => {
  const invite = page.getByRole("button", { name: "Üye davet et" })
  const sheet = page.getByRole("dialog", { name: "Üye davet et" })
  const send = sheet.getByRole("button", { name: "Daveti gönder" })

  await invite.click()
  await expect(sheet).toContainText(
    "Davet e-postayla gider. Üye adını, telefonunu ve diğer bilgilerini kendisi tamamlar."
  )
  await expect(
    sheet.getByRole("switch", {
      name: "Davet kabul edilince üyeyi etkinleştir",
    })
  ).toBeChecked()
  await send.click()
  await notice(page, "E-posta zorunlu")

  await invite.click()
  await sheet.getByLabel("E-posta").fill("kerem.zorlu@ornek.test")
  await send.click()
  await notice(page, "Bu e-posta ile üye zaten var")

  await invite.click()
  await sheet.getByLabel("E-posta").fill("ada.ersoy@ornek.test")
  await send.click()
  await notice(page, "Davet gönderildi, üye listede")
  await expect(row(page, "Ada Ersoy")).toContainText("ada.ersoy@ornek.test")
  await expect(rows(page)).toHaveCount(16)
})
