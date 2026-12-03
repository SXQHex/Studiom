import { expect, type Page, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { dateField, pick, setTime } from "../../support/fields"
import { signIn } from "../../support/sign-in"

/**
 * One event on the center desk (target `etkinlik`): the frozen "now" is the target's
 * Wednesday, the day of the salsa practice; the tango workshop is later in the month.
 */
const ids = {
  salsa: "evt_moda_0001",
  tango: "evt_moda_0002",
  picnic: "evt_moda_0003",
  halloween: "evt_moda_0004",
  winter: "evt_moda_0005",
} as const

async function open(page: Page, event: keyof typeof ids) {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto(`/management/center/program/events/${ids[event]}`)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
}

const places = (page: Page) =>
  page
    .getByRole("grid", { name: "Katılımcılar" })
    .getByRole("row")
    .filter({ has: page.getByRole("gridcell") })
const aside = (page: Page) => page.getByRole("complementary").last()
const notice = (page: Page, text: string) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible()
const confirm = (page: Page, name: string) =>
  page.getByRole("alertdialog", { name })
const sheet = (page: Page) =>
  page.getByRole("dialog", { name: "Katılımcı ekle" })

async function attended(page: Page, name: string) {
  const geldi = page
    .getByRole("group", { name: `${name} yoklama` })
    .getByRole("button", { name: "Geldi" })
  await geldi.click()
  await expect(geldi).toHaveAttribute("aria-pressed", "true")
}

test("a practice shows its facts, places, duties and terms", async ({
  page,
}) => {
  await open(page, "salsa")
  await expect(
    page.getByRole("heading", { level: 1, name: "Çarşamba Salsa Pratiği" })
  ).toBeVisible()
  await expect(page.getByText("Yayında", { exact: true })).toBeVisible()
  await Promise.all(
    ["Çar 4 Kas, 2026", "20:00 - 22:00", "Salon B", "Ücretsiz, paketli"].map(
      (fact) =>
        expect(page.getByText(fact, { exact: true }).first()).toBeVisible()
    )
  )
  await expect(
    page.getByRole("tab", { name: /Katılımcılar\s*6/ })
  ).toBeVisible()
  await expect(page.getByText("6 kayıtlı", { exact: true })).toBeVisible()
  await expect(places(page)).toHaveCount(6)
  const nehir = places(page).filter({ hasText: "Nehir Gür" })
  await expect(nehir).toContainText("Uygunluk kaybı: 12 derslik paket")
  await expect(nehir).toContainText("12 derslik paket")
  await expect(nehir).toContainText("Ücretsiz")
  await expect(nehir).toContainText("Başlamadı")

  await expect(aside(page)).toContainText("6 yer boş")
  await expect(aside(page)).toContainText(
    "Etkinlik kontenjanı Salon B oda sınırı (12) ile sınırlıdır, ders kontenjanından ayrıdır."
  )
  await expect(aside(page)).toContainText("Mert Aydın")
  await expect(aside(page)).toContainText("Yoklama kapanınca doğrulanır")
  await expect(
    aside(page).getByRole("button", { name: "Doğrula" })
  ).toBeDisabled()
  await expect(aside(page)).toContainText("İzinli ürünler")
  await expect(aside(page)).toContainText("Aylık sınırsız")
  await expect(
    page.getByRole("button", { name: "Etkinliği tamamla" })
  ).toBeEnabled()
})

test("attendance starts at the real time with a reason, closes, and the event completes", async ({
  page,
}) => {
  await open(page, "salsa")
  await page.getByRole("tab", { name: "Yoklama" }).click()
  await expect(
    page.getByText("Fiilî başlangıcı yaz, sonra yoklamayı başlat.")
  ).toBeVisible()
  const start = page.getByRole("button", { name: "Yoklamayı başlat" })
  await expect(start).toBeEnabled()

  await setTime(dateField(page, "Fiilî başlangıç"), "20:10")
  const why = page.getByLabel("Gerekçe")
  await expect(why).toBeVisible()
  await expect(start).toBeDisabled()
  await why.fill("Müzik sistemi geç kuruldu")
  await start.click()
  await notice(page, "Yoklama başladı, fiilî başlangıç 20:10 kaydedildi")
  await expect(page.getByText(/^Yoklama 20:10'.a başladı\.$/)).toBeVisible()

  const close = page.getByRole("button", { name: "Yoklamayı kapat" })
  await expect(close).toBeDisabled()
  await attended(page, "Cem Demir")
  await attended(page, "Merve Tan")
  await attended(page, "Ece Mutlu")
  await attended(page, "Burak Kaya")
  await attended(page, "Derya Sönmez")
  await attended(page, "Nehir Gür")
  await expect(
    page.getByText(
      "Nehir Gür için uygunluk uyarısı var. Geldi işaretlenebilir, ürün durumunu Üye profilinden kontrol et."
    )
  ).toBeVisible()
  await expect(
    page.getByText("Geldi 6, gelmedi 0, işaretlenmemiş 0")
  ).toBeVisible()
  await close.click()
  await notice(page, "Yoklama kapatıldı")
  await expect(page.getByText("Yoklama kapandı.")).toBeVisible()

  await aside(page).getByRole("button", { name: "Doğrula" }).click()
  await notice(page, "Mert A. görevi doğrulandı")
  await expect(aside(page)).toContainText("Görev doğrulandı")

  await page.getByRole("button", { name: "Etkinliği tamamla" }).click()
  const dialog = confirm(page, "Etkinliği tamamla")
  await expect(dialog).toContainText("Tamamlanan etkinlik düzenlenemez.")
  await expect(dialog.getByText("Tamam", { exact: true })).toHaveCount(3)
  await dialog.getByRole("button", { name: "Etkinliği tamamla" }).click()
  await notice(page, "Etkinlik tamamlandı")
  await expect(page.getByText("Tamamlandı", { exact: true })).toBeVisible()
})

test("a closed attendance is corrected with a reason", async ({ page }) => {
  await open(page, "halloween")
  await page.getByRole("tab", { name: "Yoklama" }).click()
  await expect(page.getByText("Yoklama kapandı.")).toBeVisible()
  await expect(page.getByLabel("Gerekçe")).toHaveValue(
    "Müzik sistemi geç kuruldu"
  )
  await expect(
    page.getByText("Geldi 4, gelmedi 1, işaretlenmemiş 0")
  ).toBeVisible()
  await expect(aside(page)).toContainText("Doğrulandı")
  // A completed event is not changed any more: no buttons to edit it.
  await expect(
    page.getByRole("button", { name: "Yoklamayı düzenle" })
  ).toHaveCount(0)
})

test("the completion waits for the event's day and for owed fees", async ({
  page,
}) => {
  await open(page, "tango")
  await expect(
    page.getByRole("button", { name: "Etkinliği tamamla" })
  ).toBeDisabled()
  await page.getByRole("tab", { name: "Yoklama" }).click()
  await expect(
    page.getByText("Yoklama etkinlik gününde (21 Kas) başlar.")
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Yoklamayı başlat" })
  ).toBeDisabled()
  await expect(
    page.getByText("Atölye ücreti kayıtta alınır, yoklama ücreti değiştirmez.")
  ).toBeVisible()
})

test("an owed fee is taken and a place is cancelled with a reason", async ({
  page,
}) => {
  await open(page, "tango")
  const derya = places(page).filter({ hasText: "Derya Sönmez" })
  await expect(derya).toContainText("Ödeme bekliyor ₺450")
  await derya.getByRole("button", { name: "Ödemeyi al" }).click()
  const pay = confirm(page, "Ödemeyi al")
  await expect(pay).toContainText(
    "Derya Sönmez için Tango Milonga Atölyesi ücreti tahsil edilir."
  )
  await expect(pay).toContainText("Ödeme bekliyor → Ödendi")
  await pick(pay, "Ödeme yöntemi", "Nakit")
  await pay.getByRole("button", { name: "Ödemeyi al" }).click()
  await notice(page, "Derya Sönmez ödemesi alındı, ₺450")
  await expect(derya).toContainText("Ödendi ₺450")
  await expect(derya).toContainText("Nakit")

  await places(page)
    .filter({ hasText: "Selin Aksoy" })
    .getByRole("button", { name: "Kaydı iptal et" })
    .click()
  const cancel = confirm(page, "Kaydı iptal et")
  await expect(cancel).toContainText("9 → 8")
  await expect(cancel).toContainText("₺450 ödenmişti")
  const ok = cancel.getByRole("button", { name: "Kaydı iptal et" })
  await expect(ok).toBeDisabled()
  await cancel.getByLabel("Gerekçe").fill("Üye vazgeçti")
  await ok.click()
  await notice(page, "Selin Aksoy kaydı iptal edildi")
  await expect(page.getByText("8 kayıtlı, 1 iptal")).toBeVisible()
  await expect(places(page).filter({ hasText: "Selin Aksoy" })).toContainText(
    "İptal edildi"
  )
})

test("a workshop place is chosen, its payment prepared, then confirmed", async ({
  page,
}) => {
  await open(page, "tango")
  // Every other member is blocked or already in; a freed place is taken again.
  await places(page)
    .filter({ hasText: "Selin Aksoy" })
    .getByRole("button", { name: "Kaydı iptal et" })
    .click()
  await confirm(page, "Kaydı iptal et")
    .getByLabel("Gerekçe")
    .fill("Yanlış kayıt")
  await confirm(page, "Kaydı iptal et")
    .getByRole("button", { name: "Kaydı iptal et" })
    .click()
  await notice(page, "Selin Aksoy kaydı iptal edildi")

  await page.getByRole("button", { name: "Katılımcı ekle" }).click()
  await expect(sheet(page)).toContainText(
    "Tango Milonga Atölyesi, Cmt 21 Kas. Kayıt önce önizlenir, sonra ayrıca onaylanır."
  )
  await expect(sheet(page)).toContainText("Adım 1 / 3 · Üye seç")
  // An open debt is a warning; the member can still be picked (S24).
  await expect(
    sheet(page).getByRole("radio", { name: /Kerem Zorlu/ })
  ).toBeEnabled()
  await expect(sheet(page)).toContainText("Açık borç ₺450.")
  await expect(
    sheet(page).getByRole("radio", { name: /Aylin Polat/ })
  ).toBeDisabled()
  await expect(sheet(page)).toContainText("Üye pasif.")
  // Selin Aksoy was entered twice (Kişileri birleştir); her own record comes first.
  await sheet(page).getByText("Selin Aksoy", { exact: true }).first().click()
  await expect(sheet(page)).toContainText("Önizleme")
  await expect(sheet(page)).toContainText("9 / 16")
  await expect(sheet(page)).toContainText("Sonraki adımda ödeme hazırlanır.")
  await expect(sheet(page)).toContainText("Atölye katılım şartları")
  await sheet(page).getByRole("button", { name: "Devam" }).click()

  await expect(sheet(page)).toContainText("Adım 2 / 3 · Ödeme hazırlığı")
  await expect(sheet(page)).toContainText(
    "Etkinlik kaydında indirim uygulanmaz."
  )
  await sheet(page)
    .getByRole("button", { name: "Sonra tahsil edilecek" })
    .click()
  await expect(sheet(page)).toContainText(
    "Üyenin hesabına ₺450 borç yazılır. Etkinlik tamamlanmadan tahsil edilmeli."
  )
  await expect(sheet(page).getByRole("group", { name: "Yöntem" })).toHaveCount(
    0
  )
  await sheet(page).getByRole("button", { name: "Ödemeyi hazırla" }).click()

  await expect(sheet(page)).toContainText("Adım 3 / 3 · Kesin onay")
  await expect(sheet(page)).toContainText("₺450 · sonra")
  await expect(sheet(page)).toContainText("Borç olarak yazılır.")
  const create = sheet(page).getByRole("button", { name: "Kaydı oluştur" })
  await expect(create).toBeDisabled()
  await sheet(page).getByText("Kaydı onaylıyorum").click()
  await create.click()
  await notice(page, "Selin Aksoy kaydedildi, ödeme bekliyor")
  await expect(page.getByText("9 kayıtlı, 1 iptal")).toBeVisible()
})

test("a practice skips the payment step and names the blocked packages", async ({
  page,
}) => {
  await open(page, "salsa")
  await page.getByRole("button", { name: "Katılımcı ekle" }).click()
  await expect(sheet(page)).toContainText("Adım 1 / 2 · Üye seç")
  await expect(sheet(page)).toContainText(
    "Bu Pratik için izinli ürün yok. Üyenin hakkı: 8 derslik paket."
  )
  await sheet(page).getByRole("button", { name: "Vazgeç" }).click()
  await expect(sheet(page)).toHaveCount(0)
})

test("a draft is edited and published", async ({ page }) => {
  await open(page, "picnic")
  await expect(
    page.getByText(
      "Taslak. Üyeler yayınlanana kadar etkinliği göremez ve kayıt olamaz."
    )
  ).toBeVisible()
  await expect(
    page.getByText("Yayınlanınca kayıtlar burada görünür.")
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Katılımcı ekle" })
  ).toBeDisabled()
  await expect(aside(page)).toContainText("Dış mekan, sınırsız kontenjan")

  await page.getByRole("button", { name: "Düzenle" }).click()
  const edit = page.getByRole("dialog", { name: "Etkinliği düzenle" })
  await expect(edit.getByLabel("Başlık")).toHaveValue("Açık Hava Dans Pikniği")
  await edit.getByLabel("Başlık").fill("Açık Hava Dans Şenliği")
  await edit.getByRole("button", { name: "Taslak kaydet" }).click()
  await notice(page, "Etkinlik güncellendi")
  await expect(
    page.getByRole("heading", { level: 1, name: "Açık Hava Dans Şenliği" })
  ).toBeVisible()

  await page.getByRole("button", { name: "Yayınla" }).click()
  const publish = confirm(page, "Etkinliği yayınla")
  await expect(publish).toContainText(
    "Yayınlanınca üyeler üye panelinden kayıt olabilir."
  )
  await expect(publish).toContainText("Çakışma yok")
  await expect(publish).toContainText("Dış mekan, oda sınırı yok.")
  await publish.getByRole("button", { name: "Yayınla" }).click()
  await notice(page, "Etkinlik yayınlandı")
  await expect(page.getByText("Yayında", { exact: true })).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Katılımcı ekle" })
  ).toBeEnabled()
})

test("cancelling an event needs a reason and a tick, and ends every place", async ({
  page,
}) => {
  await open(page, "tango")
  await page.getByRole("button", { name: "Etkinliği iptal et" }).click()
  const dialog = confirm(page, "Etkinliği iptal et")
  await expect(dialog).toContainText("9 kayıt iptal olur")
  await expect(dialog).toContainText("₺3.150")
  await expect(dialog).toContainText("₺900")
  const ok = dialog.getByRole("button", { name: "Etkinliği iptal et" })
  await dialog.getByLabel("Gerekçe").fill("Eğitmen müsait değil")
  await expect(ok).toBeDisabled()
  await dialog.getByText("Etkinliği iptal etmek istiyorum").click()
  await ok.click()
  await notice(page, "Etkinlik iptal edildi")
  await expect(
    page.getByText("Etkinlik iptal edildi: Eğitmen müsait değil")
  ).toBeVisible()
  await expect(page.getByText("0 kayıtlı, 9 iptal")).toBeVisible()
})

test("a cancelled event shows why and takes no places", async ({ page }) => {
  await open(page, "winter")
  await expect(
    page.getByText("Etkinlik iptal edildi: Eğitmen müsait değil")
  ).toBeVisible()
  await expect(
    page.getByText(
      "Kayıtlar iptal oldu, ödenenler alacak olarak yazıldı. Etkinlik yeniden açılmaz."
    )
  ).toBeVisible()
  await expect(page.getByText("0 kayıtlı, 3 iptal")).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Katılımcı ekle" })
  ).toBeDisabled()
  await expect(
    page.getByRole("button", { name: "Etkinliği iptal et" })
  ).toHaveCount(0)
})

test("an unknown event says so and leads back", async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Business sahibi (", "management")
  await page.goto("/management/center/program/events/evt_yok")
  await expect(
    page.getByRole("heading", { level: 1, name: "Etkinlik bulunamadı" })
  ).toBeVisible()
  await page.getByRole("link", { name: "Etkinlikler" }).last().click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Etkinlikler" })
  ).toBeVisible()
})
