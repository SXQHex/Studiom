import { expect, test, type Page } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

async function openSubscriptions(page: Page) {
  await menu(page, "Modüller").getByRole("link", { name: "Abonelik" }).click()
  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Abonelikler" })
    .click()
  await expect(page).toHaveURL(/\/platform\/subscriptions\/subscriptions$/)
}

test("the owner changes a plan and sees what no longer fits", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await openSubscriptions(page)
  await page.getByRole("row", { name: /Ritim Dans ve Reformer/ }).click()
  const sheet = page.getByRole("dialog", { name: "Ritim Dans ve Reformer" })
  await expect(sheet.getByText("Yıllık")).toBeVisible()
  await sheet.getByRole("button", { name: "Planı değiştir" }).click()

  const dialog = page.getByRole("dialog", { name: "Planı değiştir" })
  await dialog.getByRole("radio", { name: "Starter" }).click()
  await dialog.getByRole("radio", { name: "Aylık" }).click()
  const impact = dialog.getByRole("list", { name: "Değişikliğin etkisi" })
  await expect(impact).toContainText("Pro → Starter")
  await expect(impact).toContainText("Aktif üye 150, yeni limit 100")
  await dialog.getByRole("button", { name: "Planı değiştir" }).click()
  await expect(dialog).toBeHidden()
  await expect(sheet.getByText("₺3.000/ay")).toBeVisible()
})

test("a manager extends a trial but cannot change plans", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await openSubscriptions(page)
  await page.getByRole("radio", { name: "Deneme" }).click()
  await page.getByRole("row", { name: /Akış Pilates/ }).click()
  const sheet = page.getByRole("dialog", { name: "Akış Pilates" })
  await expect(
    sheet.getByText("Plan değişikliğini platform sahibi yapar.")
  ).toBeVisible()
  await expect(
    sheet.getByRole("button", { name: "Planı değiştir" })
  ).toHaveCount(0)
  const before = await sheet
    .getByText(/ \d{4}$/)
    .last()
    .textContent()
  await sheet.getByRole("button", { name: "Denemeyi uzat" }).click()
  const dialog = page.getByRole("dialog", { name: "Denemeyi uzat" })
  await dialog.getByRole("radio", { name: "14 gün" }).click()
  await dialog.getByRole("button", { name: "Denemeyi uzat" }).click()
  await expect(dialog).toBeHidden()
  await expect(sheet.getByText(/ \d{4}$/).last()).not.toHaveText(before ?? "")
})
