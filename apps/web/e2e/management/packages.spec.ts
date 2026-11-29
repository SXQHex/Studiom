import { expect, test } from "@playwright/test"

import { signIn } from "../support/sign-in"

const packagesPath = "/management/organization/definitions/packages"

test("a template change is a new version for new sales", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto(packagesPath)
  await expect(
    page.getByRole("heading", { level: 1, name: "Paketler", exact: true })
  ).toBeVisible()
  await page.getByRole("row", { name: /Dans 8 seans/ }).click()
  const sheet = page.getByRole("dialog", { name: "Dans 8 seans" })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole("note")).toContainText(
    "yalnız yeni satışlara uygulanır"
  )
  await sheet.getByLabel(/Önerilen fiyat/).fill("3500")
  await sheet.getByRole("button", { name: "Yeni sürümü kaydet" }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByRole("row", { name: /Dans 8 seans/ })).toContainText(
    "s2"
  )
})

test("a new template asks for what it sells", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto(packagesPath)
  await page.getByRole("button", { name: "Paket ekle" }).first().click()
  const sheet = page.getByRole("dialog", { name: "Paket ekle" })
  await sheet.getByRole("button", { name: "Paket ekle" }).click()
  await expect(sheet).toContainText("En az bir disiplin seç.")
  await sheet.getByLabel("Paket", { exact: true }).fill("Bachata 4")
  await sheet.getByText("Bachata", { exact: true }).click()
  await sheet.getByLabel(/Önerilen fiyat/).fill("1800")
  await sheet.getByRole("button", { name: "Paket ekle" }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByRole("row", { name: /Bachata 4/ })).toBeVisible()
})

test("Starter cannot offer freezing", async ({ page }) => {
  await signIn(page, "Starter sahibi (Nefes Yoga)", "management")
  await page.goto(packagesPath)
  await page.getByRole("button", { name: "Paket ekle" }).first().click()
  const sheet = page.getByRole("dialog", { name: "Paket ekle" })
  await expect(sheet.getByLabel(/Önerilen fiyat/)).toBeVisible()
  await expect(sheet.getByLabel(/Dondurma/)).toHaveCount(0)
})
