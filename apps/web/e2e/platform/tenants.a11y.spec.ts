import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { menu, signIn } from "../support/sign-in"

test("the overview and the organization list have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await expect(page.getByText("Nefes Yoga")).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await menu(page, "Modüller").getByRole("link", { name: "Kiracılar" }).click()
  await expect(page.getByRole("rowheader").first()).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})
