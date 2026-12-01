import { expect, test, type Page } from "@playwright/test"

import { signIn } from "../support/sign-in"

const owner = "Pro sahibi (Ritim)"
const manager = "Business org. yöneticisi (Örnek Dans Stüdyosu)"
const base = "/management/organization"

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true })

const drawn = [
  ["definitions/disciplines", "Disiplinler"],
  ["definitions/workSchedule", "Çalışma takvimi"],
  ["definitions/templates", "Şablonlar ve hatırlatmalar"],
  ["definitions/documents", "Belgeler"],
  ["definitions/policies", "Politikalar"],
  ["organizations/overview", "Genel bakış"],
  ["organizations/profile", "Profil ve marka"],
  ["organizations/centers", "Merkezler"],
  ["organizations/applications", "Başvurular"],
  ["organizations/team", "Ekip"],
  ["organizations/security", "Güvenlik"],
  ["organizations/billing", "Abonelik ve faturalar"],
  ["organizations/ownership", "Sahiplik ve kapatma"],
] as const

for (const [path, title] of drawn) {
  test(`${title} opens for the owner`, async ({ page }) => {
    await signIn(page, owner, "management")
    await page.goto(`${base}/${path}`)
    await expect(heading(page, title)).toBeVisible()
  })
}

test("the owner routes a new application to a center", async ({ page }) => {
  await signIn(page, owner, "management")
  await page.goto(`${base}/organizations/applications`)
  await expect(heading(page, "Başvurular")).toBeVisible()
  await page.getByRole("row", { name: /Aslı Tunç/ }).click()
  const sheet = page.getByRole("dialog", { name: "Aslı Tunç" })
  await expect(sheet).toBeVisible()
  await sheet.getByRole("button", { name: "Yönlendir", exact: true }).click()
  await expect(sheet).toContainText("merkezine yönlendirildi")
  // Routing removes the footer actions; the sheet's own close button stays.
  await sheet.getByRole("button", { name: "Kapat", exact: true }).click()
  await expect(sheet).toBeHidden()
  // The list opens on new applications, and none is left.
  await expect(page.getByText("Bu durumda başvuru yok")).toBeVisible()
})

test("an org. manager asks the owner instead of inviting", async ({ page }) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/organizations/team`)
  await expect(heading(page, "Ekip")).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Organizasyon yöneticisi davet et" })
  ).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Merkez yöneticiliği iste" })
  ).toBeVisible()
  // The seeded request for Beşiktaş Şube waits for the owner.
  const request = page
    .getByRole("listitem")
    .filter({ hasText: "Mehmet Kara · Beşiktaş Şube yöneticiliği" })
  await expect(request).toContainText("Bekliyor")
})

for (const path of ["security", "ownership"]) {
  test(`${path} stays with the owner`, async ({ page }) => {
    await signIn(page, manager, "management")
    await page.goto(`${base}/organizations/${path}`)
    await expect(page.getByText("Bu sayfa sahibe açık")).toBeVisible()
  })
}
