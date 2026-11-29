import { expect, test } from "@playwright/test"

import { signIn } from "../../support/sign-in"

test("Starter's center report has the basics only", async ({ page }) => {
  await signIn(page, "Starter sahibi (Nefes Yoga)", "management")
  await page.goto("/management/center/centers/reports")
  await expect(
    page.getByRole("heading", { level: 1, name: "Raporlar", exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("grid", { name: "Disiplinlere göre doluluk" })
  ).toBeVisible()
  await expect(page.getByRole("grid", { name: "Eğitmenler" })).toHaveCount(0)
  await expect(page.getByText("Aday hunisi")).toHaveCount(0)
})

test("a center's audit has no reads and shows refusals", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/centers/audit")
  const log = page.getByRole("grid", { name: "Denetim" })
  await expect(log.getByRole("row").nth(1)).toBeVisible()
  await expect(page.getByRole("radio", { name: "Erişim kaydı" })).toHaveCount(0)
  await page.getByRole("main").getByRole("button", { name: /Sonuç/ }).click()
  await page.getByRole("option", { name: "Reddedildi" }).click()
  await expect(log.getByRole("row").nth(1)).toContainText(
    "İade yalnız merkez yöneticisine açık"
  )
})

test("pages of the module not drawn yet still open the shell's page", async ({
  page,
}) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/centers/rooms")
  await expect(
    page.getByRole("heading", { level: 1, name: "Salonlar", exact: true })
  ).toBeVisible()
})
