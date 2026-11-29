import { expect, test } from "@playwright/test"

import { signIn } from "../support/sign-in"

test("a manager writes an announcement to some plans and publishes it; it then stays as sent", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/announcements")
  const table = page.getByRole("grid", { name: "Duyurular" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)

  await page.getByRole("button", { name: "Yeni duyuru" }).click()
  const sheet = page.getByRole("dialog", { name: "Yeni duyuru" })
  await sheet.getByLabel("Başlık").fill("Yeni ödeme yöntemi")
  await sheet
    .getByLabel("Metin")
    .fill("Havale bildirimi artık uygulamadan yapılabiliyor.")
  await sheet.getByText("Pro", { exact: true }).click()
  await sheet.getByText("Business", { exact: true }).click()
  await sheet.getByRole("button", { name: "Yayınla" }).click()
  await expect(sheet).toBeHidden()

  const row = table.getByRole("row", { name: /Yeni ödeme yöntemi/ })
  await expect(row).toContainText("Yayınlandı")
  await expect(row).toContainText(/Pro.+Business/)
  await row.click()
  const sent = page.getByRole("dialog", { name: "Yeni ödeme yöntemi" })
  await expect(sent).toContainText("Selin Koç")
  await expect(sent.getByRole("textbox")).toHaveCount(0)
})

test("a draft is edited, then deleted", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/announcements")
  const table = page.getByRole("grid", { name: "Duyurular" })
  await table.getByRole("row", { name: /Merkezler arası rapor/ }).click()
  const sheet = page.getByRole("dialog", { name: "Taslağı düzenle" })
  await sheet.getByLabel("Başlık").fill("Merkezler arası rapor Ocak'ta")
  await sheet.getByRole("button", { name: "Taslağı kaydet" }).click()
  await expect(sheet).toBeHidden()
  const row = table.getByRole("row", { name: /Ocak'ta/ })
  await expect(row).toContainText("Taslak")

  await row.click()
  await page
    .getByRole("dialog", { name: "Taslağı düzenle" })
    .getByRole("button", { name: "Taslağı sil" })
    .click()
  await expect(table.getByRole("rowheader")).toHaveCount(1)
})
