import { expect, test, type Locator, type Page } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { isPhone, signIn } from "../../support/sign-in"

/** A block of the grid, by the name the target gives it: "Title, Çar 18:30 - 19:30, Salon B". */
const block = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}`) })

const notice = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).last()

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
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/calendar")
  await expect(
    page.getByRole("heading", { level: 1, name: "Ders programı" })
  ).toBeVisible()
})

test("the program opens on the week and switches to one day", async ({
  page,
}) => {
  const week = page.getByText("2 - 8 Kasım 2026")
  await expect(week).toBeVisible()
  await page.getByRole("button", { name: "Gün", exact: true }).click()
  await expect(page.getByText("4 Kasım 2026, Çar")).toBeVisible()
  await page.getByRole("button", { name: "Sonraki" }).click()
  await expect(page.getByText("5 Kasım 2026, Per")).toBeVisible()
  await page.getByRole("button", { name: "Bugün" }).click()
  await expect(page.getByText("4 Kasım 2026, Çar")).toBeVisible()
  await page.getByRole("button", { name: "Hafta", exact: true }).click()
  await expect(week).toBeVisible()
})

test("the room and instructor filters narrow the grid", async ({ page }) => {
  await expect(block(page, "Bachata başlangıç, ")).toHaveCount(2)
  await page
    .getByRole("combobox", { name: "Salon" })
    .selectOption({ label: "Stüdyo C" })
  await expect(block(page, "Bachata başlangıç, ")).toHaveCount(0)
  await expect(block(page, "Özel ders · ")).toHaveCount(2)
  await page
    .getByRole("combobox", { name: "Salon" })
    .selectOption({ label: "Tüm salonlar" })
  await page
    .getByRole("combobox", { name: "Eğitmen" })
    .selectOption({ label: "Mert A." })
  await expect(block(page, "Bachata başlangıç, ")).toHaveCount(2)
  await expect(block(page, "Salsa ")).toHaveCount(0)
})

test("a session opens its sheet and is edited for this week only", async ({
  page,
}) => {
  await block(page, "Bachata başlangıç, Çar 18:30").click()
  const sheet = page.getByRole("dialog", { name: "Bachata başlangıç" })
  await expect(sheet).toContainText("9 / 12")
  await expect(sheet).toContainText("Planlandı")
  await sheet.getByRole("button", { name: "Düzenle" }).click()
  const edit = page.getByRole("dialog", { name: "Seansı düzenle" })
  await expect(
    edit.getByRole("button", { name: "Değişikliği kaydet" })
  ).toBeDisabled()
  await edit.getByLabel("Başlangıç").fill("20:00")
  await expect(edit).toContainText("Önceki: Çar 18:30 - 19:30 · Salon B")
  await edit.getByRole("button", { name: "Değişikliği kaydet" }).click()
  await expect(
    notice(page, "Yalnız Çar 4 Kas seansı değişti, üyelere bildirim gönderildi")
  ).toBeVisible()
  await expect(block(page, "Bachata başlangıç, Çar 20:00")).toBeVisible()
})

test("a cancelled session gets a makeup that must not clash", async ({
  page,
}) => {
  await block(page, "Bachata orta, Cum 19:00").click()
  await page
    .getByRole("dialog", { name: "Bachata orta" })
    .getByRole("button", { name: "İptal et" })
    .click()
  const cancel = page.getByRole("dialog", { name: "Seansı iptal et" })
  const confirm = cancel.getByRole("button", { name: "Seansı iptal et" })
  await expect(confirm).toBeDisabled()
  await cancel
    .getByRole("combobox", { name: /Neden/ })
    .selectOption({ label: "Eğitmen rahatsız" })
  await cancel.getByRole("switch", { name: "Telafi seansı planla" }).focus()
  await page.keyboard.press("Space")
  await expect(cancel.getByRole("alert")).toContainText("ile çakışıyor.")
  await expect(confirm).toBeDisabled()
  await cancel.getByLabel("Başlangıç").fill("20:30")
  await expect(cancel.getByRole("alert")).toBeHidden()
  await confirm.click()
  await expect(
    notice(
      page,
      "Cum 6 Kas seansı iptal edildi, telafi planlandı, üyelere bildirim gönderildi"
    )
  ).toBeVisible()
})

test("Shift and the arrow keys move a session as a draft (S9)", async ({
  page,
}) => {
  await block(page, "Pilates mat, Sal 10:00").focus()
  await page.keyboard.press("Shift+ArrowRight")
  await expect(notice(page, "Buraya taşınamaz")).toBeVisible()

  await block(page, "Salsa başlangıç, Çar 19:00").focus()
  await page.keyboard.press("Shift+ArrowDown")
  await expect(
    block(page, "Salsa başlangıç, Çar 19:15 - 20:45, Salon A, taslak")
  ).toBeFocused()
  const bar = page.getByRole("region", { name: "Kaydedilmemiş değişiklikler" })
  await expect(bar).toContainText("1 seans değişti, 5 üye etkilenecek")
  await bar.getByRole("button", { name: "Kaydet" }).click()

  const dialog = page.getByRole("dialog", { name: "Değişiklikleri kaydet" })
  await expect(dialog).toContainText("Çar 19:00 → Çar 19:15")
  await expect(dialog).toContainText("5 üyenin rezervasyonu etkilenir")
  await dialog.getByRole("switch", { name: "Üyelere bildirim gönder" }).focus()
  await page.keyboard.press("Space")
  await dialog.getByRole("button", { name: "Kaydet" }).click()
  await expect(notice(page, "1 seans kaydedildi")).toBeVisible()
  await expect(bar).toBeHidden()
  await expect(block(page, "Salsa başlangıç, Çar 19:15")).toBeVisible()
})

test("a dragged session stays a draft until it is undone", async ({ page }) => {
  test.skip(isPhone(page), "Dragging is checked with a mouse")
  await dragDown(page, block(page, "Bachata başlangıç, Çar 18:30"))
  const bar = page.getByRole("region", { name: "Kaydedilmemiş değişiklikler" })
  await expect(bar).toContainText("1 seans değişti, 9 üye etkilenecek")
  await bar.getByRole("button", { name: "Geri al" }).click()
  await expect(bar).toBeHidden()
  await expect(notice(page, "Değişiklikler geri alındı")).toBeVisible()
  await expect(block(page, "Bachata başlangıç, Çar 18:30")).toBeVisible()
})

test("a weekly series is previewed and created", async ({ page }) => {
  await page.getByRole("button", { name: "Seans ekle" }).click()
  const sheet = page.getByRole("dialog")
  await expect(
    sheet.getByRole("heading", { name: "Seri oluştur" })
  ).toBeVisible()
  await expect(sheet).toContainText("Oluşacak seanslar (8)")
  await expect(sheet).toContainText("Per 12 Kas, 19:00 - 20:00")
  await sheet.getByRole("button", { name: "Tek seans" }).click()
  await expect(
    sheet.getByRole("heading", { name: "Tek seans ekle" })
  ).toBeVisible()
  await expect(sheet).toContainText("Oluşacak seanslar (1)")
  await sheet.getByRole("button", { name: "Haftalık seri" }).click()
  await sheet.getByRole("button", { name: "Seriyi oluştur (8 seans)" }).click()
  await expect(
    notice(page, "Seri oluşturuldu: 8 seans, Arjantin tango teknik")
  ).toBeVisible()
  await expect(page.getByText("9 - 15 Kasım 2026")).toBeVisible()
  await expect(block(page, "Arjantin tango teknik, Per 19:00")).toBeVisible()
})

test("an event is shown on the grid beside the sessions (Ö1)", async ({
  page,
}) => {
  await expect(
    page.getByText("Etkinlik: Çarşamba Salsa Pratiği", { exact: true })
  ).toBeAttached()
  await page
    .getByRole("combobox", { name: "Eğitmen" })
    .selectOption({ label: "Mert A." })
  await expect(
    page.getByText("Etkinlik: Çarşamba Salsa Pratiği", { exact: true })
  ).toHaveCount(0)
})

test("a teacher's week shows the load and the hours they are away (Ö3)", async ({
  page,
}) => {
  await page
    .getByRole("combobox", { name: "Eğitmen" })
    .selectOption({ label: "Elif K." })
  await expect(page.getByText("Elif Kara", { exact: true })).toBeVisible()
  await expect(page.getByText(/^Bu hafta \d+ seans, /)).toBeVisible()
  await expect(
    page.getByText("Uygunluk ve izinlerle çakışma yok")
  ).toBeVisible()
  await expect(page.getByText("Uygun değil").first()).toBeAttached()
})

test("a teacher who does not give the class cannot take it over (Ö3)", async ({
  page,
}) => {
  await block(page, "Bachata orta, Cum 19:00").click()
  const sheet = page.getByRole("dialog", { name: "Bachata orta" })
  await expect(sheet).toContainText("Haftalık seri · süresiz")
  await expect(sheet).toContainText("Sabit grup")
  await expect(sheet).toContainText("Derya Sönmez")
  await sheet.getByRole("button", { name: "Eğitmeni değiştir" }).click()
  const coach = page.getByRole("dialog", { name: "Eğitmeni değiştir" })
  const pick = coach.getByRole("combobox", { name: "Yeni eğitmen" })
  await expect(pick).toContainText("Elif Kara (dersi vermiyor)")
  await pick.selectOption({ label: "Elif Kara (dersi vermiyor)" })
  await expect(coach).toContainText(
    "Elif bu dersi vermiyor. Stüdyo > Eğitmenler bölümünde ders listesine ekle."
  )
})
