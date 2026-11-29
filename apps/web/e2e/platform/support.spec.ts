import { expect, test, type Page } from "@playwright/test"

import { menu, signIn } from "../support/sign-in"

async function openTickets(page: Page) {
  await menu(page, "Modüller").getByRole("link", { name: "Destek" }).click()
  await expect(page).toHaveURL(/\/platform\/support\/tickets$/)
}

test("a manager opens a tenant as support from a ticket, read only, and leaves", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await openTickets(page)
  const table = page.getByRole("grid", { name: "Talepler" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)
  await table.getByRole("row", { name: /Yeni üye ekleyemiyoruz/ }).click()
  const sheet = page.getByRole("dialog", { name: "Yeni üye ekleyemiyoruz" })
  await sheet.getByRole("button", { name: "Destek olarak aç" }).click()

  const dialog = page.getByRole("dialog", { name: "Destek olarak açılsın mı?" })
  await expect(dialog.getByLabel("Gerekçe")).toHaveValue(
    "Talep: Yeni üye ekleyemiyoruz"
  )
  await dialog.getByRole("button", { name: "Salt okunur aç" }).click()

  await expect(page).toHaveURL(/\/management\//)
  const banner = page.getByRole("region", { name: "Destek kipi" })
  await expect(banner).toContainText("Destek kipi: Nefes Yoga")
  await expect(banner).toContainText("Salt okunur")
  await expect(banner.getByRole("timer")).toHaveText(/^(30:00|29:\d\d)$/)
  await expect(
    banner.getByRole("button", { name: "Yazma yetkisi aç" })
  ).toHaveCount(0)

  await banner.getByRole("button", { name: "Destekten çık" }).click()
  await expect(page).toHaveURL(/\/platform\/support\/supportSessions$/)
  const log = page.getByRole("grid", { name: "Destek oturumları" })
  await expect(log.getByRole("row").nth(1)).toContainText("Nefes Yoga")
  await expect(log.getByRole("row").nth(1)).toContainText("Selin Koç")
})

test("the owner opens writing with a second reason; never in an own tenant", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/tenants/organizations/org_business")
  await page.getByRole("button", { name: "Destek olarak aç" }).click()
  const own = page.getByRole("dialog", { name: "Destek olarak açılsın mı?" })
  await own.getByLabel("Gerekçe").fill("Deneme")
  await own.getByRole("button", { name: "Salt okunur aç" }).click()
  await expect(
    own.getByText("Bu organizasyonda kendi bağın var.", { exact: false })
  ).toBeVisible()
  await own.getByRole("button", { name: "Vazgeç" }).click()

  await page.goto("/platform/tenants/organizations/org_trial")
  await page.getByRole("button", { name: "Destek olarak aç" }).click()
  const dialog = page.getByRole("dialog", { name: "Destek olarak açılsın mı?" })
  await dialog.getByLabel("Gerekçe").fill("Salon tanımı talebi")
  await dialog.getByRole("button", { name: "Salt okunur aç" }).click()
  const banner = page.getByRole("region", { name: "Destek kipi" })
  await expect(banner).toContainText("Destek kipi: Akış Pilates")

  await banner.getByRole("button", { name: "Yazma yetkisi aç" }).click()
  const elevate = page.getByRole("dialog", {
    name: "Yazma yetkisi açılsın mı?",
  })
  await elevate
    .getByLabel("Yazma gerekçesi")
    .fill("Sahibin isteğiyle salon birlikte tanımlanacak")
  await elevate.getByRole("button", { name: "Yazmayı aç" }).click()
  await expect(banner).toContainText("Yazma açık")
  await expect(
    banner.getByRole("button", { name: "Yazma yetkisi aç" })
  ).toHaveCount(0)
})
