import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { signIn } from "../support/sign-in"

test("subscriptions and their side panel have no WCAG 2.2 AA violations", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/subscriptions/subscriptions")
  await expect(page.getByRole("rowheader").first()).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("row", { name: /Akış Pilates/ }).click()
  await expect(page.getByRole("dialog", { name: "Akış Pilates" })).toBeVisible()
  // Half-faded text during the opening animation is not what people read.
  await expect(page.locator("[data-entering]")).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])
})
