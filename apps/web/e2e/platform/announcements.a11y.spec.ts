import { expect, test } from "@playwright/test"

import { axeViolations, sheetSettled } from "../support/axe"
import { signIn } from "../support/sign-in"

test("announcements, a draft and a sent one have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/announcements")
  const table = page.getByRole("grid", { name: "Duyurular" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)
  expect(await axeViolations(page)).toEqual([])

  await table.getByRole("row", { name: /Merkezler arası rapor/ }).click()
  await expect(
    page.getByRole("dialog", { name: "Taslağı düzenle" })
  ).toBeVisible()
  await sheetSettled(page)
  expect(await axeViolations(page)).toEqual([])
})

test("a sent announcement has no WCAG 2.2 AA violations", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/announcements")
  await page
    .getByRole("grid", { name: "Duyurular" })
    .getByRole("row", { name: /Planlı bakım/ })
    .click()
  await expect(page.getByRole("dialog", { name: /Planlı bakım/ })).toBeVisible()
  await sheetSettled(page)
  expect(await axeViolations(page)).toEqual([])
})
