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

test("the setup queue and the create organization dialog have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/tenants/organizations")
  await expect(
    page.getByRole("list", { name: "Kurulum kuyruğu" })
  ).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
  await page
    .getByRole("button", { name: "Organizasyon oluştur", exact: true })
    .click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await expect(page.locator("[data-entering]")).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])
})

test("a suspended organization and the suspend dialog have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/tenants/organizations/org_suspended")
  await expect(page.getByRole("note")).toBeVisible()
  expect(await axeViolations(page)).toEqual([])
  await page.goto("/platform/tenants/organizations/org_starter")
  await page.getByRole("button", { name: "Askıya al" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await expect(page.locator("[data-entering]")).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])
})
