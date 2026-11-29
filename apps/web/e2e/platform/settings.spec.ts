import { expect, test, type Page } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

/** Through the menus: a reload would start the mock world over. */
async function openPage(page: Page, module: string, name: string) {
  await menu(page, "Modüller").getByRole("link", { name: module }).click()
  await menu(page, "Sayfalar").getByRole("link", { name }).click()
}

test("the platform owner changes the defaults; new trials, the audit log and the help page follow", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/system/settings")
  const trial = page.getByLabel("Deneme süresi (gün)")
  await expect(trial).toHaveValue("14")
  await trial.fill("21")
  await page.getByLabel("Destek oturumu süresi (dakika)").fill("45")
  await page.getByLabel("Destek e-postası").fill("yardim@example.com")
  await page.getByRole("button", { name: "Ayarları kaydet" }).click()
  await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible()

  await openPage(page, "Sistem", "Platform denetim kaydı")
  const log = page.getByRole("grid", { name: "Platform denetim kaydı" })
  await expect(log.getByRole("row").nth(1)).toContainText(
    "Ayarlar değiştirildi"
  )

  await openPage(page, "Kiracılar", "Organizasyonlar")
  await page
    .getByRole("button", { name: "Organizasyon oluştur", exact: true })
    .click()
  const create = page.getByRole("dialog")
  await expect(create.getByText("21 günlük deneme")).toBeVisible()
  await create.getByRole("button", { name: "Vazgeç" }).click()
  await expect(create).toBeHidden()

  await page.getByRole("link", { name: "Yardım" }).first().click()
  await expect(
    page.getByRole("link", { name: "yardim@example.com" })
  ).toBeVisible()
})

test("a manager reads the defaults but changes nothing", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/system/settings")
  await expect(
    page.getByText("Ayarları yalnız Platform sahibi değiştirir.")
  ).toBeVisible()
  await expect(page.getByLabel("Deneme süresi (gün)")).toHaveAttribute(
    "readonly",
    ""
  )
  await expect(
    page.getByRole("button", { name: "Ayarları kaydet" })
  ).toHaveCount(0)
})
