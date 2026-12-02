import { expect, type Page, test } from "@playwright/test"

import { selectField } from "../../support/fields"
import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

/** Moda's "Arjantin tango teknik" at 14:30, ten minutes after the frozen clock (target `seans`). */
const sessionPath = "/management/center/program/sessions/ses_moda_0110"

test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto(sessionPath)
  await expect(
    page.getByRole("heading", { level: 1, name: "Arjantin tango teknik" })
  ).toBeVisible()
})

const notice = (page: Page, text: string) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible()

test("the session shows its facts, participants and places", async ({
  page,
}) => {
  await expect(page.getByText("Yoklama açık", { exact: true })).toBeVisible()
  await expect(page.getByText("4 Kasım, Çarşamba")).toBeVisible()
  await expect(page.getByText("14:30 - 15:30")).toBeVisible()
  const panel = page.getByRole("tabpanel", { name: /Katılımcılar/ })
  await expect(panel).toContainText("8 kesin, 1 iptal")
  const table = panel.getByRole("grid", { name: "Katılımcılar" })
  // Eight bookings and Tolga's cancelled one, under the header row.
  await expect(table.getByRole("row")).toHaveCount(10)
  await expect(table.getByRole("row", { name: /Tolga Y\./ })).toContainText(
    "İptal edildi"
  )
  await panel.getByRole("textbox", { name: "Üye ara" }).fill("zzz")
  await expect(panel).toContainText("Aramana uygun üye yok.")

  await expect(page.getByText("4 yer boş")).toBeVisible()
  await expect(page.getByText("12 yerden 8'i ayrılmış")).toBeAttached()
})

test("attendance is started, marked, closed and corrected with a reason", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Yoklamayı başlat" }).click()
  const panel = page.getByRole("tabpanel", { name: "Yoklama" })
  await expect(panel).toContainText(/Yoklama 14:2\d'de başladı\./)
  await expect(
    page.getByRole("button", { name: "Yoklamayı başlat" })
  ).toBeDisabled()
  const close = panel.getByRole("button", { name: "Yoklamayı kapat" })
  await expect(close).toBeDisabled()

  const came = panel.getByRole("button", { name: "Geldi" })
  // One after another: each mark waits for the one before it.
  await Array.from({ length: 8 }, (_, i) => i).reduce(
    (done, i) => done.then(() => came.nth(i).click()),
    Promise.resolve()
  )
  await expect(panel).toContainText("Geldi 8, gelmedi 0, işaretlenmemiş 0")
  await close.click()
  await notice(page, "Yoklama kapatıldı")
  await expect(page.getByText("Yoklama kapandı", { exact: true })).toBeVisible()
  await expect(came.first()).toBeDisabled()

  await panel.getByRole("button", { name: "Yoklamayı düzenle" }).click()
  await panel.getByRole("button", { name: "Gelmedi" }).first().click()
  await expect(panel).toContainText("1 işaret değişecek.")
  const save = panel.getByRole("button", { name: "Düzeltmeyi kaydet" })
  await expect(save).toBeDisabled()
  await panel
    .getByRole("textbox", { name: "Düzeltme gerekçesi" })
    .fill("Üye gelmemişti")
  await save.click()
  await notice(page, "Yoklama düzeltildi")
  await expect(panel).toContainText("Gerekçe: Üye gelmemişti")
  await expect(panel).toContainText("Geldi 7, gelmedi 1")
})

test("a manager books past a full category only with a reason", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Katılımcı ekle" }).click()
  const sheet = page.getByRole("dialog", { name: "Katılımcı ekle" })
  // Who cannot be booked says why.
  await expect(sheet.getByRole("radio", { name: /Aylin Polat/ })).toBeDisabled()
  await expect(sheet).toContainText("Üye pasif.")
  await expect(sheet.getByRole("radio", { name: /Emre Vural/ })).toBeDisabled()

  await sheet.getByText("Tolga Yıldız", { exact: true }).click()
  await expect(sheet).toContainText("Erkek4 / 3")
  const submit = sheet.getByRole("button", { name: "Rezervasyon oluştur" })
  await expect(submit).toBeDisabled()
  await sheet.getByText("Kontenjanı aşarak ekle").click()
  await sheet.getByRole("textbox", { name: /Gerekçe/ }).fill("Eğitmen onayladı")
  await submit.click()
  await notice(page, "Kontenjan aşılarak eklendi")
  const row = page.getByRole("row", { name: /Tolga Y\./ })
  await expect(row).toContainText("Kontenjan aşımı")
  await expect(page.getByText("9 kesin, 0 iptal")).toBeVisible()
})

test("the waiting list adds and removes people in order", async ({ page }) => {
  await page.getByRole("tab", { name: /Bekleme listesi/ }).click()
  const panel = page.getByRole("tabpanel", { name: /Bekleme listesi/ })
  await expect(panel).toContainText("3 kişi sırada")
  await expect(panel).toContainText("Erkek kategorisi 3 / 3 dolu.")
  const settled = panel.getByRole("grid", { name: "Sonuçlananlar" })
  await expect(settled).toContainText("Kabul etti")
  await expect(settled).toContainText("Süresi doldu")

  await panel.getByRole("button", { name: "Çıkar" }).first().click()
  const dialog = page.getByRole("dialog", { name: "Bekleme listesinden çıkar" })
  await expect(dialog).toContainText("Arkasındaki 2 üye bir sıra yukarı çıkar.")
  await dialog.getByRole("button", { name: "Sıradan çıkar" }).click()
  await notice(page, "Kerem Z. sıradan çıkarıldı")
  await expect(panel).toContainText("2 kişi sırada")
  await expect(settled).toContainText("Çıkarıldı")

  await panel.getByRole("button", { name: "Listeye ekle" }).click()
  const sheet = page.getByRole("dialog", { name: "Bekleme listesine ekle" })
  await sheet.getByText("Emre Vural", { exact: true }).click()
  await expect(sheet).toContainText("3. sıra")
  await expect(sheet).toContainText("Hak süresi doldu")
  await sheet.getByRole("button", { name: "Listeye ekle" }).click()
  await notice(page, "Emre V. bekleme listesine eklendi")
  await expect(panel).toContainText("3 kişi sırada")
  await expect(panel).toContainText("Teklif verilmez: Hak süresi doldu")
})

test("an edit is previewed before it is applied", async ({ page }) => {
  await page.getByRole("button", { name: "Seansı düzenle" }).click()
  const sheet = page.getByRole("dialog", { name: "Seansı düzenle" })
  await sheet.getByRole("textbox", { name: "Bitiş" }).fill("15:45")
  await sheet.getByRole("button", { name: "Değişikliği önizle" }).click()
  const preview = page.getByRole("dialog", { name: "Değişiklik önizlemesi" })
  await expect(preview).toContainText("Değişecek seanslar (1)")
  await expect(preview).toContainText("Saat: 14:30 - 15:30 → 14:30 - 15:45")
  await preview.getByRole("button", { name: "Değişiklikleri uygula" }).click()
  await notice(page, "Değişiklikler kaydedildi")
  await expect(page.getByText("75 dk")).toBeVisible()
})

test("cancelling opens the session's cancel step", async ({ page }) => {
  await page.getByRole("button", { name: "Seansı iptal et" }).click()
  const sheet = page.getByRole("dialog", { name: "Seansı iptal et" })
  await expect(selectField(sheet, /Neden.*/)).toBeVisible()
  await sheet.getByRole("button", { name: "Geri" }).click()
  await expect(sheet).toBeHidden()
})

test("another center's session is not drawn in this center's desk", async ({
  page,
}) => {
  // The address keeps the session when the center changes; the desk leads to the program.
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto(sessionPath)
  await expect(
    page.getByRole("heading", { level: 1, name: "Ders programı" })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/management\/center\/program\/calendar$/)
  await expect(
    page.getByRole("heading", { name: "Arjantin tango teknik" })
  ).toHaveCount(0)
})
