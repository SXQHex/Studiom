import { expect, test } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

test("the overview counts the tenants and names who needs a call", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await expect(
    page.getByRole("heading", { level: 1, name: "Genel bakış" })
  ).toBeVisible()
  await expect(
    page.getByText("Aktif organizasyon", { exact: true })
  ).toBeVisible()
  const nearLimits = page
    .getByRole("heading", { name: "Limite yaklaşanlar" })
    .locator("xpath=ancestor::*[@data-slot='card']")
  await expect(nearLimits.getByText("Nefes Yoga")).toBeVisible()
  await expect(
    nearLimits.getByRole("progressbar", { name: "Aktif üye" })
  ).toHaveAttribute("aria-valuetext", "97 / 100")
  await page.getByRole("link", { name: "Bütün denemeler" }).click()
  await expect(page).toHaveURL(/\/platform\/tenants\/trials$/)
})

test("organizations are searched and listed by status", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await menu(page, "Modüller").getByRole("link", { name: "Kiracılar" }).click()
  await expect(page).toHaveURL(/\/platform\/tenants\/organizations$/)
  const table = page.getByRole("grid", { name: "Organizasyonlar" })
  await expect(table.getByRole("row")).toHaveCount(6)
  await page
    .getByRole("searchbox", { name: "Ad, adres ya da sahip ara" })
    .fill("ayşe")
  await expect(table.getByRole("row")).toHaveCount(2)
  await expect(table.getByRole("rowheader")).toHaveText(/Nefes Yoga/)

  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Askıdakiler" })
    .click()
  const suspended = page.getByRole("grid", { name: "Askıdakiler" })
  await expect(suspended.getByRole("rowheader")).toHaveText(/Salsa Sokağı/)
})

test("an organization opens with its centers, usage and notes", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await menu(page, "Modüller").getByRole("link", { name: "Kiracılar" }).click()
  await page
    .getByRole("grid", { name: "Organizasyonlar" })
    .getByRole("row", { name: /Mavi Hareket/ })
    .click()
  await expect(page).toHaveURL(
    /\/platform\/tenants\/organizations\/org_business$/
  )
  await expect(
    page.getByRole("heading", { level: 1, name: "Mavi Hareket" })
  ).toBeVisible()
  await expect(
    page.getByRole("grid", { name: "Merkezler" }).getByRole("rowheader")
  ).toHaveCount(3)
  await expect(
    page.getByRole("progressbar", { name: "Aktif üye" })
  ).toHaveAttribute("aria-valuetext", "300 / 1.250")

  const note = "Yeni merkez için sözleşme gönderildi."
  await page.getByLabel("Yeni not").fill(note)
  await page.getByRole("button", { name: "Notu ekle" }).click()
  await expect(
    page.getByRole("listitem").filter({ hasText: note })
  ).toContainText("Selin Koç")
  await expect(page.getByLabel("Yeni not")).toHaveValue("")
})

test("an unknown organization says so", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/tenants/organizations/org_none")
  await expect(
    page.getByRole("heading", { level: 1, name: "Organizasyon bulunamadı" })
  ).toBeVisible()
})

test("the platform opens an organization and invites its owner", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await menu(page, "Modüller").getByRole("link", { name: "Kiracılar" }).click()
  await page.getByRole("button", { name: "Organizasyon oluştur" }).click()
  const dialog = page.getByRole("dialog", { name: "Organizasyon oluştur" })
  await dialog.getByLabel("Organizasyon adı").fill("Ritim")
  await expect(dialog.getByLabel("Adres")).toHaveValue("ritim")
  await dialog.getByRole("radio", { name: "Pro" }).click()
  await dialog.getByLabel("Ad", { exact: true }).fill("Derya")
  await dialog.getByLabel("Soyad").fill("Uçar")
  await dialog.getByLabel("E-posta").fill("derya.ucar@example.com")
  await dialog.getByRole("button", { name: "Oluştur ve davet et" }).click()
  await expect(dialog.getByText("Bu adres kullanılıyor.")).toBeVisible()

  await dialog.getByLabel("Organizasyon adı").fill("Kuzey Barre")
  await dialog.getByLabel("Adres").fill("kuzey-barre")
  await dialog.getByRole("button", { name: "Oluştur ve davet et" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Kuzey Barre" })
  ).toBeVisible()
  await expect(page.getByText("Davet bekliyor")).toBeVisible()
  await expect(page.getByText("Derya Uçar")).toBeVisible()
})
