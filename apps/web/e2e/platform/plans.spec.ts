import { expect, test, type Page } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

async function openPlans(page: Page) {
  await menu(page, "Modüller").getByRole("link", { name: "Abonelik" }).click()
  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Planlar ve fiyatlar" })
    .click()
  await expect(page).toHaveURL(/\/platform\/subscriptions\/plans$/)
}

test("the owner publishes a new plan version after reading its impact", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await openPlans(page)
  const table = page.getByRole("grid", { name: "Planlar ve fiyatlar" })
  await expect(table.getByRole("rowheader")).toHaveText([
    "Starter",
    "Pro",
    "Business",
  ])
  await table.getByRole("row", { name: /Starter/ }).click()
  const sheet = page.getByRole("dialog")
  await expect(sheet.getByText("Geçerli sürüm v1")).toBeVisible()
  await expect(sheet.getByText("İlk yayın")).toBeVisible()

  await sheet.getByRole("button", { name: "Planı düzenle" }).click()
  await expect(
    sheet.getByRole("button", { name: "Sürümü hazırla" })
  ).toBeDisabled()
  await sheet.getByLabel("Aylık fiyat (TL)").fill("3300")
  await sheet.getByLabel("Aktif üye", { exact: true }).fill("90")
  await sheet
    .getByText("Bekleme listesi ve süreli yer teklifi", { exact: true })
    .click()
  await expect(
    sheet.getByRole("checkbox", {
      name: "Bekleme listesi ve süreli yer teklifi",
    })
  ).toBeChecked()
  await sheet.getByRole("button", { name: "Sürümü hazırla" }).click()

  const changes = sheet.getByRole("list", { name: "Değişiklikler" })
  await expect(changes).toContainText("Aylık: ₺3.000 → ₺3.300")
  await expect(changes).toContainText("Aktif üye: 100 → 90")
  await expect(changes).toContainText(
    "Eklendi: Bekleme listesi ve süreli yer teklifi"
  )
  const impact = sheet.getByRole("list", { name: "Etki" })
  await expect(impact).toContainText("v1 → v2")
  await expect(impact).toContainText(
    "Nefes Yoga yenilemede yeni limiti aşar: Aktif üye 97, yeni limit 90"
  )
  const publish = sheet.getByRole("button", { name: "v2 yayınla" })
  await expect(publish).toBeDisabled()
  await sheet.getByLabel("Sürüm notu").fill("Aralık fiyat güncellemesi")
  await sheet.getByText("Etkiyi okudum", { exact: true }).click()
  await publish.click()

  await expect(sheet.getByText("Geçerli sürüm v2")).toBeVisible()
  await expect(sheet.getByText("Aralık fiyat güncellemesi")).toBeVisible()
  await expect(
    table.getByRole("row", { name: /Starter/ }).getByText("v2")
  ).toBeVisible()
})

test("a manager reads the plans but cannot edit them", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await openPlans(page)
  await page
    .getByRole("grid", { name: "Planlar ve fiyatlar" })
    .getByRole("row", { name: /Business/ })
    .click()
  const sheet = page.getByRole("dialog", { name: "Business" })
  await expect(
    sheet.getByText("Birleşik raporlar", { exact: false })
  ).toBeVisible()
  await expect(
    sheet.getByText("Planları platform sahibi düzenler.")
  ).toBeVisible()
  await expect(
    sheet.getByRole("button", { name: "Planı düzenle" })
  ).toHaveCount(0)
})
