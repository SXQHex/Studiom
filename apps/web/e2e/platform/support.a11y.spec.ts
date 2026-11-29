import { expect, test } from "@playwright/test"

import { axeViolations, overlaysSettled, sheetSettled } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the tickets, a ticket, the support dialog and the banner have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/tickets")
  const table = page.getByRole("grid", { name: "Talepler" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)
  expect(await axeViolations(page)).toEqual([])

  await table.getByRole("row", { name: /Yeni üye ekleyemiyoruz/ }).click()
  const sheet = page.getByRole("dialog", { name: "Yeni üye ekleyemiyoruz" })
  await expect(sheet).toBeVisible()
  await sheetSettled(page)
  expect(await axeViolations(page)).toEqual([])

  await sheet.getByRole("button", { name: "Destek olarak aç" }).click()
  const dialog = page.getByRole("dialog", { name: "Destek olarak açılsın mı?" })
  await expect(dialog.getByLabel("Gerekçe")).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])

  await dialog.getByRole("button", { name: "Salt okunur aç" }).click()
  await expect(page.getByRole("region", { name: "Destek kipi" })).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})

test("the support session log has no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/support/supportSessions")
  await expect(
    page.getByRole("grid", { name: "Destek oturumları" }).getByRole("row")
  ).toHaveCount(3)
  expect(await axeViolations(page)).toEqual([])
})
