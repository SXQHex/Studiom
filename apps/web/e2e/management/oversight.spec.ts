import { expect, test, type Page } from "@playwright/test"

import { signIn } from "../support/sign-in"

/** Business has three centers, so its org. manager sees Gözetim (ADR-002). */
const manager = "Business org. yöneticisi (Örnek Dans Stüdyosu)"
const base = "/management/organization/oversight"

/** The center filter: the select of the page, not a menu entry. */
const centerSelect = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: /Merkez/ })

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true })

const drawn = [
  ["exceptions", "İstisnalar"],
  ["people", "Kişiler"],
  ["calendar", "Takvim"],
  ["bookings", "Rezervasyonlar"],
  ["finance", "Finans"],
  ["reports", "Raporlar"],
  ["audit", "Denetim"],
] as const

for (const [path, title] of drawn) {
  test(`Gözetim › ${title} opens for the org. manager`, async ({ page }) => {
    await signIn(page, manager, "management")
    await page.goto(`${base}/${path}`)
    await expect(heading(page, title)).toBeVisible()
  })
}

test("exceptions say who did what and why, and filter by type", async ({
  page,
}) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/exceptions`)
  const feed = page.getByRole("list", { name: "İstisnalar" })
  await expect(feed.getByRole("listitem").first()).toBeVisible()
  await expect(feed).toContainText("Merkez yöneticisi olarak")

  await page.getByRole("main").getByRole("button", { name: /Tür/ }).click()
  await page.getByRole("option", { name: "İade", exact: true }).click()
  await expect(feed.getByRole("listitem").first()).toContainText("İade")
  await expect(feed.getByText("İndirim", { exact: true })).toHaveCount(0)
  await expect(feed).toContainText("kalan hakların yarısı iade edildi")
})

test("row-level pages have no all-centers choice", async ({ page }) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/finance`)
  await expect(heading(page, "Finans")).toBeVisible()
  await centerSelect(page).click()
  await expect(
    page.getByRole("option", { name: "Bostancı Şube" })
  ).toBeVisible()
  await expect(page.getByRole("option", { name: "Tüm merkezler" })).toHaveCount(
    0
  )
})

test("a person opens read-only and says the access is logged", async ({
  page,
}) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/people?center=ctr_t_bostanci`)
  await expect(heading(page, "Kişiler")).toBeVisible()
  await page.getByRole("grid").getByRole("link").first().click()
  await expect(page).toHaveURL(/person=/)
  await expect(page.getByRole("note")).toContainText("erişim kaydına yazılır")
  await expect(page.getByText("Salt okunur", { exact: true })).toBeVisible()
})

test("the audit log keeps reads apart and names the binding", async ({
  page,
}) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/audit`)
  const log = page.getByRole("grid", { name: "Denetim" })
  await expect(log.getByRole("row").nth(1)).toBeVisible()
  await page.getByRole("radio", { name: "Erişim kaydı" }).click()
  const first = log.getByRole("row").nth(1)
  await expect(first).toContainText("Kişi kaydı açıldı")
  await expect(first).toContainText("Org. yöneticisi · Örnek Dans Stüdyosu")
})

test("Business reports set the centers side by side", async ({ page }) => {
  await signIn(page, manager, "management")
  await page.goto(`${base}/reports`)
  await expect(heading(page, "Raporlar")).toBeVisible()
  const centers = page.getByRole("grid", { name: "Merkezlere göre" })
  await expect(centers).toContainText("Moda Merkez")
  await expect(centers).toContainText("Beşiktaş Şube")
  // One center: the comparison goes, the teachers stay (advanced).
  await centerSelect(page).click()
  await page.getByRole("option", { name: "Bostancı Şube" }).click()
  await expect(centers).toHaveCount(0)
  await expect(page.getByRole("grid", { name: "Eğitmenler" })).toBeVisible()
})
