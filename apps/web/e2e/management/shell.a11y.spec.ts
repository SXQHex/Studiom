import { expect, test } from "@playwright/test"

import { axeViolations } from "../support/axe"
import { signIn } from "../support/sign-in"

test("the management shell has no WCAG 2.2 AA violations", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/program/calendar")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  expect(await axeViolations(page)).toEqual([])

  await page.getByRole("button", { name: "Tema" }).click()
  await expect(page.getByRole("menu")).toBeVisible()
  // Overlays fade in; contrast is measured once they are opaque.
  await expect(page.locator('[data-slot="dropdown-menu-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toBeHidden()

  await page.getByRole("button", { name: "Bildirimler" }).click()
  await expect(page.getByRole("dialog", { name: "Bildirimler" })).toContainText(
    "Yeni bildirim yok"
  )
  await expect(page.locator('[data-slot="sheet-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})

test("the search window and the center menu have no violations", async ({
  page,
}) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.keyboard.press("Control+k")
  const dialog = page.getByRole("dialog", { name: "Sayfalarda ara" })
  await expect(dialog).toHaveCSS("opacity", "1")
  expect(await axeViolations(page)).toEqual([])
  await page.goto("/management")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await page
    .getByRole("button", { name: /Kadıköy/ })
    .filter({ visible: true })
    .click()
  await expect(page.getByRole("menu")).toBeVisible()
  // Contrast is measured once the menu is opaque.
  await expect(page.locator('[data-slot="dropdown-menu-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})

test("the phone drawer has no violations", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 851 })
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page
    .getByRole("button", { name: "Menüyü daralt veya genişlet" })
    .click()
  await expect(page.getByRole("dialog", { name: "Menü" })).toBeVisible()
  await expect(page.locator('[data-slot="sheet-content"]')).toHaveCSS(
    "opacity",
    "1"
  )
  expect(await axeViolations(page)).toEqual([])
})
