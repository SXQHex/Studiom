import { expect, test, type Page } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

/** Through the menus: a reload would start the mock world over. */
async function openAudit(page: Page) {
  await menu(page, "Modüller").getByRole("link", { name: "Sistem" }).click()
  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Platform denetim kaydı" })
    .click()
  await expect(page).toHaveURL(/\/platform\/system\/audit$/)
}

test("what the team does lands in the platform audit log, and the log filters by action", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/tenants/organizations/org_trial")
  await page.getByRole("button", { name: "Askıya al" }).click()
  const dialog = page.getByRole("dialog", {
    name: "Organizasyon askıya alınsın mı?",
  })
  await dialog.getByLabel("Gerekçe").fill("Sahte kayıt şüphesi")
  await dialog.getByRole("button", { name: "Askıya al" }).click()
  await expect(dialog).toBeHidden()

  await openAudit(page)
  const log = page.getByRole("grid", { name: "Platform denetim kaydı" })
  const newest = log.getByRole("row").nth(1)
  await expect(newest).toContainText("Organizasyon askıya alındı")
  await expect(newest).toContainText("Akış Pilates")
  await expect(newest).toContainText("Selin Koç")
  await expect(newest).toContainText("Sahte kayıt şüphesi")

  await page.getByRole("button", { name: /İşlem/ }).click()
  await page.getByRole("option", { name: "Plan sürümü yayınlandı" }).click()
  await expect(log.getByRole("rowheader")).toHaveCount(3)
  await expect(log.getByRole("row").nth(1)).toContainText("Tüm platform")
})
