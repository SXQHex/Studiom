import { expect, test } from "@playwright/test"

import { axeViolations, sheetSettled } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the plans, a plan and its editor have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/subscriptions/plans")
  const table = page.getByRole("grid", { name: "Planlar ve fiyatlar" })
  await expect(table.getByRole("rowheader")).toHaveCount(3)
  expect(await axeViolations(page)).toEqual([])

  await table.getByRole("row", { name: /Pro/ }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await sheetSettled(page)
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Planı düzenle" }).click()
  await page.getByLabel("Yıllık fiyat (TL)").fill("110000")
  await page.getByRole("button", { name: "Sürümü hazırla" }).click()
  await expect(page.getByRole("list", { name: "Etki" })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})
