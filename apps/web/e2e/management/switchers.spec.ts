import { expect, test, type Page } from "@playwright/test"

import { isPhone, menu, showMenu, signIn } from "../support/sign-in"

const header = (page: Page) => page.getByRole("banner")

const visibleButton = (page: Page, name: RegExp) =>
  page.getByRole("button", { name }).filter({ visible: true })

test("the switcher lists the shell names and leads to another shell", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await header(page)
    .getByRole("button", { name: "Platform", exact: true })
    .click()
  await expect(page.getByRole("menuitem")).toHaveText([
    "Platform",
    "Yönetim",
    "Ben",
  ])
  await page.getByRole("menuitem", { name: "Yönetim" }).click()
  await expect(page).toHaveURL(/\/management\//)
  await expect(
    header(page).getByRole("button", { name: "Yönetim", exact: true })
  ).toBeVisible()
  // A long center name must not push the header off a narrow screen.
  await expect(
    header(page).getByRole("button", { name: "Bildirimler" })
  ).toBeInViewport({ ratio: 1 })
})

test("one place to go shows no switcher", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await expect(
    header(page).getByRole("button", { name: "Platform", exact: true })
  ).toHaveCount(0)
})

const cornered = async (page: Page) => {
  // The rail's foot on a desktop and in the phone drawer, else the bar's start.
  const link = page
    .getByRole("link", { name: "Kullanıcı değiştir" })
    .filter({ visible: true })
  await expect(link).toHaveCount(1)
  const box = await link.boundingBox()
  const size = page.viewportSize()
  expect(box?.x).toBeLessThan(32)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan(
    (size?.height ?? 0) - 32
  )
  await link.click()
  await expect(page).toHaveURL(/\/auth\/login$/)
}

test("switching user sits in the bottom start corner", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await cornered(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await showMenu(page)
  await cornered(page)
})

test("the center menu lists the centers and leads to their page", async ({
  page,
}) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  // At the head of the panel, which a phone opens as a drawer.
  await showMenu(page)
  await visibleButton(page, /Kadıköy/).click()
  await expect(page.getByRole("menuitem", { name: "Kadıköy" })).toBeVisible()
  await page.getByRole("menuitem", { name: "Merkezleri yönet" }).click()
  await expect(page).toHaveURL(
    /\/management\/organization\/organizations\/centers$/
  )
})

test("the search window goes to a page", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  if (isPhone(page)) await page.keyboard.press("Control+k")
  else await page.getByRole("textbox", { name: "Sayfalarda ara" }).click()
  const dialog = page.getByRole("dialog", { name: "Sayfalarda ara" })
  await expect(dialog).toBeVisible()
  await page.keyboard.type("bekleme")
  await expect(dialog.getByRole("menuitem")).toHaveCount(1)
  await dialog.getByRole("menuitem", { name: "Bekleme listeleri" }).click()
  await expect(page).toHaveURL(/\/management\/center\/program\/waitlists$/)
  await expect(dialog).toBeHidden()
})

test("Control+K opens and closes the search window", async ({ page }) => {
  await signIn(page, "Pro sahibi (Ritim)", "management")
  // The shortcut also works while a menu entry has the focus.
  await showMenu(page)
  const entry = menu(page, "Modüller").getByRole("link", { name: "Program" })
  await entry.click()
  await expect(page).toHaveURL(/\/program\//)
  await entry.focus()
  await page.keyboard.press("Control+k")
  const dialog = page.getByRole("dialog", { name: "Sayfalarda ara" })
  await expect(dialog).toBeVisible()
  await page.keyboard.type("yok böyle bir sayfa")
  await expect(dialog.getByText("Sayfa bulunamadı.")).toBeVisible()
  await page.keyboard.press("Escape")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})
