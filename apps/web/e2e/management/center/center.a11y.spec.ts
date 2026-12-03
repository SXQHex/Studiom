import { expect, test } from "@playwright/test"

import { axeViolations, overlaysSettled, sheetSettled } from "../../support/axe"
import { freezeClock } from "../../support/clock"
import { dateField, setTime } from "../../support/fields"
import { signIn } from "../../support/sign-in"

const pages = [
  ["today/today", "Bugünün programı"],
  ["program/calendar", "Ders programı"],
  ["program/sessions/ses_kadikoy_0024", "Reformer pilates"],
  ["program/privateRequests", "Özel ders talepleri"],
  ["program/waitlists", "Bekleme listeleri"],
  ["people/members", "Üyeler"],
  ["people/inbox", "Gelen kutusu"],
] as const

for (const [path, heading] of pages) {
  test(`${heading} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await freezeClock(page)
    await signIn(page, "Pro sahibi (Ritim)", "management")
    await page.goto(`/management/center/${path}`)
    await expect(
      page.getByRole("heading", { level: 1, name: heading })
    ).toBeVisible()
    // Lists load after the heading; wait until no skeleton is left.
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
    expect(await axeViolations(page)).toEqual([])
  })
}

test("a member profile and the session dialogs have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/people/members")
  await page.getByRole("link", { name: "Profili aç" }).click()
  await expect(page.getByRole("heading", { name: "Belgeler" })).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  await page.goto("/management/center/program/calendar")
  await page.getByRole("button", { name: "Seans ekle" }).click()
  const sheet = page.getByRole("dialog", { name: "Seri oluştur" })
  await expect(sheet).toHaveCSS("opacity", "1")
  // The dialog sits inside the sheet panel; the panel is what fades in.
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()

  // The session sheet of an upcoming session (target `#oc-sheet`).
  await page.locator(".ev:not(.ev-past):not(.ev-cx)").first().click()
  const summary = page.getByRole("dialog")
  await expect(summary.getByRole("button", { name: "Düzenle" })).toBeVisible()
  await expect(summary).toHaveCSS("opacity", "1")
  // The dialog sits inside the sheet panel; the panel is what fades in.
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})

test("the session page's tabs, sheets and dialog have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/sessions/ses_moda_0110")
  await expect(
    page.getByRole("heading", { level: 1, name: "Arjantin tango teknik" })
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Katılımcı ekle" }).click()
  const add = page.getByRole("dialog", { name: "Katılımcı ekle" })
  await add.getByText("Tolga Yıldız", { exact: true }).click()
  await expect(add.getByText("Kontenjanı aşarak ekle")).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(add).toBeHidden()

  await page.getByRole("tab", { name: /Bekleme listesi/ }).click()
  await page.getByRole("button", { name: "Çıkar" }).first().click()
  const remove = page.getByRole("dialog", { name: "Bekleme listesinden çıkar" })
  await expect(remove).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await remove.getByRole("button", { name: "Vazgeç" }).click()

  await page.getByRole("tab", { name: "Yoklama" }).click()
  await page.getByRole("button", { name: "Yoklamayı başlat" }).click()
  await expect(
    page.getByRole("button", { name: "Geldi" }).first()
  ).toBeEnabled()
  // The buttons fade in from their disabled opacity; contrast is read once they are opaque.
  await expect(page.getByRole("button", { name: "Gelmedi" }).last()).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Seansı düzenle" }).click()
  await expect(
    page.getByRole("dialog", { name: "Seansı düzenle" })
  ).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})

test("the private request list and its sheet have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/privateRequests")
  await expect(
    page.getByRole("heading", { level: 1, name: "Özel ders talepleri" })
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  // Kerem's request: open debt and a document to accept (target `#tl-sheet`).
  await page.getByRole("row", { name: /Kerem Zorlu/ }).click()
  const sheet = page.getByRole("dialog", {
    name: "Kerem Zorlu özel ders talebi",
  })
  await expect(sheet.getByText("Kabul bekliyor")).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])

  await sheet
    .getByRole("button", { name: "Alternatif öner", exact: true })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Alternatif öner" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test("the events list and the add event sheet have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/events")
  await expect(
    page.getByRole("heading", { level: 1, name: "Etkinlikler" })
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  // The workshop form with its effects and the first blocking reason (target `#ev-sheet`).
  await page.getByRole("button", { name: "Etkinlik ekle" }).click()
  const sheet = page.getByRole("dialog", { name: "Etkinlik ekle" })
  await expect(sheet.getByText("Başlık yaz.")).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])

  await sheet.getByText("Paketli Pratik", { exact: true }).click()
  await expect(sheet.getByText("Katılabilen ürünler")).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test("the event page, its register sheet and dialogs have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/events/evt_moda_0002")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tango Milonga Atölyesi" })
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  // A fee taken on the desk asks for the method (target `#ed-confirm`).
  await page
    .getByRole("row", { name: /Derya Sönmez/ })
    .getByRole("button", { name: "Ödemeyi al" })
    .click()
  const pay = page.getByRole("alertdialog", { name: "Ödemeyi al" })
  await expect(pay).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await pay.getByRole("button", { name: "Vazgeç" }).click()
  await expect(pay).toBeHidden()

  // The candidates with their blocking reasons (target `#ed-sheet`).
  await page.getByRole("button", { name: "Katılımcı ekle" }).click()
  const add = page.getByRole("dialog", { name: "Katılımcı ekle" })
  await expect(add.getByText("Üye pasif.").first()).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(add).toBeHidden()

  // Today's practice: attendance started late asks for a reason.
  await page.goto("/management/center/program/events/evt_moda_0001")
  await page.getByRole("tab", { name: "Yoklama" }).click()
  await setTime(dateField(page, "Fiilî başlangıç"), "20:10")
  await expect(page.getByLabel("Gerekçe")).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Etkinliği iptal et" }).click()
  await expect(
    page.getByRole("alertdialog", { name: "Etkinliği iptal et" })
  ).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})

test("the member list and the invitation sheet have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/people/members")
  await expect(
    page.getByRole("heading", { level: 1, name: "Üyeler" })
  ).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Üye davet et" }).click()
  await expect(page.getByRole("dialog", { name: "Üye davet et" })).toBeVisible()
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})
