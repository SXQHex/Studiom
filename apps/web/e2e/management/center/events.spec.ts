import { expect, type Page, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { dateField, pick, setDate, setTime } from "../../support/fields"
import { showMenu, signIn } from "../../support/sign-in"

/** Moda's workshops and practice nights, as the target lists them (target `etkinlikler`). */
test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/events")
  await expect(
    page.getByRole("heading", { level: 1, name: "Etkinlikler" })
  ).toBeVisible()
})

const rows = (page: Page) =>
  page
    .getByRole("grid", { name: "Etkinlikler" })
    .getByRole("row")
    .filter({ has: page.getByRole("gridcell") })
const sheet = (page: Page) =>
  page.getByRole("dialog", { name: "Etkinlik ekle" })

async function openSheet(page: Page) {
  await page.getByRole("button", { name: "Etkinlik ekle" }).click()
  await expect(sheet(page)).toBeVisible()
}

async function tickTeacher(page: Page, name: string) {
  await sheet(page)
    .getByRole("group", { name: "Görevli eğitmenler" })
    .locator("label")
    .filter({ hasText: name })
    .click()
}

test("the list shows every event with its room, places, fee and state", async ({
  page,
}) => {
  await expect(rows(page)).toHaveCount(5)
  await expect(page.getByText("5 etkinlik")).toBeVisible()
  const tango = rows(page).filter({ hasText: "Tango Milonga Atölyesi" })
  await expect(tango).toContainText("Atölye")
  await expect(tango).toContainText("Salon A")
  await expect(tango).toContainText("9 / 16")
  await expect(tango).toContainText("₺450")
  await expect(tango).toContainText("Yayında")
  const salsa = rows(page).filter({ hasText: "Çarşamba Salsa Pratiği" })
  await expect(salsa).toContainText("Paketli Pratik")
  await expect(salsa).toContainText("Salon B")
  await expect(salsa).toContainText("Ücretsiz")
  const picnic = rows(page).filter({ hasText: "Açık Hava Dans Pikniği" })
  await expect(picnic).toContainText("Dış mekan")
  await expect(picnic).toContainText("0 / Sınırsız")
  await expect(rows(page).filter({ hasText: "Kış Salsa Kampı" })).toContainText(
    "İptal edildi"
  )
  await expect(page.getByText("Kayıt alıyor")).toBeVisible()
  await expect(page.getByText("₺900", { exact: true }).first()).toBeVisible()
  await expect(page.getByText("2 kayıt", { exact: true })).toBeVisible()
})

test("the state filter and the search narrow the list, and clearing restores it", async ({
  page,
}) => {
  const filter = page.getByRole("group", { name: "Durum" })
  await filter.getByRole("button", { name: "Taslak", exact: true }).click()
  await expect(
    filter.getByRole("button", { name: "Taslak", exact: true })
  ).toHaveAttribute("aria-pressed", "true")
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText("Açık Hava Dans Pikniği")
  await filter.getByRole("button", { name: "Tümü", exact: true }).click()

  await page.getByPlaceholder("Etkinlik ara").fill("salsa")
  await expect(rows(page)).toHaveCount(2)
  await page.getByPlaceholder("Etkinlik ara").fill("zzz")
  await expect(page.getByText("Bu filtreye uyan etkinlik yok")).toBeVisible()
  await page.getByRole("button", { name: "Filtreleri temizle" }).click()
  await expect(rows(page)).toHaveCount(5)
})

test("a workshop is saved as a draft, opens on its page and joins the list", async ({
  page,
}) => {
  await openSheet(page)
  await expect(sheet(page).getByText("Başlık yaz.")).toBeVisible()
  const save = sheet(page).getByRole("button", { name: "Taslak kaydet" })
  await expect(save).toBeDisabled()

  await sheet(page).getByLabel("Başlık").fill("Bachata atölyesi")
  await setDate(dateField(sheet(page), "Tarih"), "2026-11-12")
  await expect(
    sheet(page).getByText("En az bir görevli eğitmen seç.")
  ).toBeVisible()
  await tickTeacher(page, "Elif Kara")
  await expect(sheet(page).getByText("16 / oda 16")).toBeVisible()
  await expect(save).toBeEnabled()
  await save.click()

  // Like the target, the new draft opens on its own page.
  await expect(
    page.getByRole("heading", { level: 1, name: "Bachata atölyesi" })
  ).toBeVisible()
  await expect(
    page.getByRole("status").filter({ hasText: "Taslak kaydedildi" })
  ).toBeVisible()
  await expect(
    page.getByText(
      "Taslak. Üyeler yayınlanana kadar etkinliği göremez ve kayıt olamaz."
    )
  ).toBeVisible()
  await page.getByRole("link", { name: "Etkinlikler" }).first().click()
  await expect(rows(page)).toHaveCount(6)
  const added = rows(page).filter({ hasText: "Bachata atölyesi" })
  await expect(added).toContainText("Salon A")
  await expect(added).toContainText("Taslak")
})

test("the sheet blocks a room clash, a full room and a free workshop", async ({
  page,
}) => {
  await openSheet(page)
  await sheet(page).getByLabel("Başlık").fill("Milonga tekrar")
  await tickTeacher(page, "Mert Aydın")

  await setDate(dateField(sheet(page), "Tarih"), "2026-11-21")
  await expect(
    sheet(page).getByText(
      "Çakışma: Tango Milonga Atölyesi etkinliği aynı salonda aynı saatte."
    )
  ).toBeVisible()
  await setDate(dateField(sheet(page), "Tarih"), "2026-11-12")

  await sheet(page).getByLabel("Kontenjan").fill("20")
  await expect(
    sheet(page).getByText(
      "Salon A oda sınırı 16. Daha çok kişi için dış mekan seç."
    )
  ).toBeVisible()
  await sheet(page).getByLabel("Kontenjan").fill("12")

  await sheet(page).getByLabel("Ücret").fill("")
  await expect(
    sheet(page).getByText(
      "Atölye ücreti yaz. Ücretsiz etkinlik için Paketli Pratik seç."
    )
  ).toBeVisible()
  await expect(
    sheet(page).getByRole("button", { name: "Taslak kaydet" })
  ).toBeDisabled()
})

test("a practice offers the lesson packages, unlimited first and ticked", async ({
  page,
}) => {
  await openSheet(page)
  await sheet(page).getByText("Paketli Pratik", { exact: true }).click()
  const products = sheet(page).getByRole("group", {
    name: "Katılabilen ürünler",
  })
  await expect(products.locator("label")).toHaveText([
    "Aylık sınırsız",
    "12 derslik paket",
    "8 derslik paket",
  ])
  await expect(
    products.getByRole("checkbox", { name: "Aylık sınırsız" })
  ).toBeChecked()
  await expect(
    sheet(page).getByText(
      "Ücretsiz. Ürünü uygun üyeler kayıt olur, ders hakkı tüketilmez."
    )
  ).toBeVisible()
})

test("a row opens the event's page", async ({ page }) => {
  await rows(page).filter({ hasText: "Tango Milonga Atölyesi" }).click()
  await expect(page).toHaveURL(/\/program\/events\/evt_moda_0002$/)
  await expect(
    page.getByRole("heading", { level: 1, name: "Tango Milonga Atölyesi" })
  ).toBeVisible()
})

test("a room taken after the draft was saved stops its publish", async ({
  page,
}) => {
  await openSheet(page)
  await sheet(page).getByLabel("Başlık").fill("Bachata atölyesi")
  await setDate(dateField(sheet(page), "Tarih"), "2026-11-12")
  await setTime(dateField(sheet(page), "Başlangıç"), "19:00")
  await setTime(dateField(sheet(page), "Bitiş"), "20:00")
  await tickTeacher(page, "Elif Kara")
  await sheet(page).getByRole("button", { name: "Taslak kaydet" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Bachata atölyesi" })
  ).toBeVisible()

  // A lesson is put in the same room and hour from the program; the mock data lives
  // in the page, so the way there is the menu, not a reload.
  await showMenu(page)
  await page
    .getByRole("link", { name: "Takvim" })
    .filter({ visible: true })
    .click()
  await page.getByRole("button", { name: "Seans ekle" }).click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Tek seans" })
    .click()
  const add = page.getByRole("dialog", { name: "Tek seans ekle" })
  await expect(add).toContainText("Per 12 Kas, 19:00 - 20:00")
  await pick(add, "Salon", "Salon A")
  await add.getByRole("button", { name: "Seansı oluştur" }).click()
  await expect(add).toBeHidden()

  await showMenu(page)
  await page
    .getByRole("link", { name: "Etkinlikler" })
    .filter({ visible: true })
    .click()
  await rows(page).filter({ hasText: "Bachata atölyesi" }).click()
  await page.getByRole("button", { name: "Yayınla" }).click()
  const publish = page.getByRole("alertdialog", { name: "Etkinliği yayınla" })
  await expect(publish).toContainText("Çakışma:")
  await expect(publish).not.toContainText("Çakışma yok")
  await expect(publish.getByRole("button", { name: "Yayınla" })).toBeDisabled()
})

test("another center's event is not drawn in this center's desk", async ({
  page,
}) => {
  // The address keeps the event when the center changes; the desk leads to its own list.
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/program/events/evt_moda_0001")
  await expect(
    page.getByRole("heading", { level: 1, name: "Etkinlikler" })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/management\/center\/program\/events$/)
  await expect(
    page.getByRole("heading", { name: "Çarşamba Salsa Pratiği" })
  ).toHaveCount(0)
})
