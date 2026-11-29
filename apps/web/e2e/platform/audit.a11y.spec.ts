import { expect, test } from "@playwright/test"

import { axeViolations, overlaysSettled } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the platform audit log has no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/system/audit")
  const log = page.getByRole("grid", { name: "Platform denetim kaydı" })
  await expect(log.getByRole("rowheader").first()).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: /İşlem/ }).click()
  await expect(page.getByRole("listbox")).toBeVisible()
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})
