import { expect, test } from "@playwright/test"

import { axeViolations, overlaysSettled, sheetSettled } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the team, a member and the invitation have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/system/team")
  const table = page.getByRole("grid", { name: "Platform ekibi" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)
  expect(await axeViolations(page)).toEqual([])

  await table.getByRole("row", { name: /Selin Koç/ }).click()
  await expect(page.getByRole("dialog", { name: "Selin Koç" })).toBeVisible()
  await sheetSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await page
    .getByRole("dialog", { name: "Selin Koç" })
    .getByRole("button", { name: "Kapat" })
    .first()
    .click()
  await overlaysSettled(page)

  await page.getByRole("button", { name: "Kişi davet et" }).click()
  await expect(
    page.getByRole("dialog", { name: "Platform ekibine kişi ekle" })
  ).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})
