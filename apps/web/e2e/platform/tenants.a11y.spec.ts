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

test("an organization's page has no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/tenants/organizations/org_trial")
  await expect(
    page.getByRole("heading", { level: 1, name: "Akış Pilates" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})

test("the create organization dialog has no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/tenants/organizations")
  await page.getByRole("button", { name: "Organizasyon oluştur" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
})
