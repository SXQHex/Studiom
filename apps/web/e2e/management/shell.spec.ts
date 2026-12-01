import { expect, test } from "@playwright/test"

import { isPhone, menu, showMenu, signIn } from "../support/sign-in"

const pro = "Pro sahibi (Ritim)"
const starter = "Starter sahibi (Nefes Yoga)"
const staff = "Personel, resepsiyon (Ritim)"

test("modules and their pages lead to one address each", async ({ page }) => {
  await signIn(page, pro, "management")
  await showMenu(page)
  await menu(page, "Modüller").getByRole("link", { name: "Program" }).click()
  await expect(page).toHaveURL(/\/management\/center\/program\/calendar$/)
  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Bekleme listeleri" })
    .click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Bekleme listeleri" })
  ).toBeVisible()
  await showMenu(page)
  await expect(
    menu(page, "Sayfalar").getByRole("link", { name: "Bekleme listeleri" })
  ).toHaveAttribute("aria-current", "page")
  if (isPhone(page)) await page.keyboard.press("Escape")
  // One click is one history entry.
  await page.goBack()
  await expect(page).toHaveURL(/\/management\/center\/program\/calendar$/)
})

test("a plan hides what it does not include", async ({ page }) => {
  await signIn(page, starter, "management")
  await showMenu(page)
  await menu(page, "Modüller").getByRole("link", { name: "Program" }).click()
  // The module opens its first page by a redirect; let it land and the page draw
  // before the goto below, or the redirect can still interrupt that goto.
  await expect(page).toHaveURL(/\/management\/center\/program\/calendar$/)
  await expect(
    page.getByRole("heading", { level: 1, name: "Ders programı" })
  ).toBeVisible()
  await expect(
    menu(page, "Sayfalar").getByRole("link", { name: "Takvim" })
  ).toBeVisible()
  await expect(
    menu(page, "Sayfalar").getByRole("link", { name: "Bekleme listeleri" })
  ).toHaveCount(0)
  // One center, run by the owner: no oversight copy of the same data.
  await expect(
    menu(page, "Modüller").getByRole("link", { name: "Gözetim" })
  ).toHaveCount(0)

  await page.goto("/management/center/program/waitlists")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Bekleme listeleri mevcut planında yok",
    })
  ).toBeVisible()
})

test("staff open only the modules their manager chose", async ({ page }) => {
  await signIn(page, staff, "management")
  await showMenu(page)
  await expect(
    menu(page, "Modüller").getByRole("link", { name: "Satış" })
  ).toBeVisible()
  await expect(
    menu(page, "Modüller").getByRole("link", { name: "Merkez" })
  ).toHaveCount(0)

  await page.goto("/management/center/centers/team")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Bu sayfaya erişimin yok",
    })
  ).toBeVisible()
  await page.goto("/management/center/centers/nothing")
  await expect(
    page.getByRole("heading", { level: 1, name: "Sayfa bulunamadı" })
  ).toBeVisible()
})

test("the desktop panel collapses to the icon rail", async ({ page }) => {
  test.skip(isPhone(page), "Phones have no sidebar")
  await signIn(page, pro, "management")
  await menu(page, "Modüller").getByRole("link", { name: "Program" }).click()
  const pageLink = menu(page, "Sayfalar").getByRole("link", { name: "Takvim" })
  await expect(pageLink).toBeVisible()
  const toggle = page.getByRole("button", {
    name: "Menüyü daralt veya genişlet",
  })
  await toggle.click()
  await expect(pageLink).toBeHidden()
  await expect(
    menu(page, "Modüller").getByRole("link", { name: "Satış" })
  ).toBeVisible()
  // The choice survives a reload.
  await page.reload()
  await expect(pageLink).toBeHidden()
  await toggle.click()
  await expect(pageLink).toBeVisible()
})

test("icon only modules show their name on hover", async ({ page }) => {
  test.skip(isPhone(page), "Phones show the names under the icons")
  await signIn(page, pro, "management")
  await menu(page, "Modüller").getByRole("link", { name: "Satış" }).hover()
  await expect(page.getByRole("tooltip")).toHaveText("Satış")
})

test("a phone keeps the Yönetim menu in a drawer, with no bars", async ({
  page,
}) => {
  test.skip(!isPhone(page), "Desktops show the sidebar")
  await signIn(page, pro, "management")
  await expect(page.getByRole("navigation", { name: "Modüller" })).toBeHidden()
  await showMenu(page)
  await menu(page, "Modüller").getByRole("link", { name: "Program" }).click()
  await menu(page, "Sayfalar")
    .getByRole("link", { name: "Etkinlikler" })
    .click()
  // The drawer stays for the page choice and closes once a page is chosen.
  await expect(page).toHaveURL(/\/program\/events$/)
  await expect(page.getByRole("dialog")).toBeHidden()
  // A module with one page closes it at once.
  await showMenu(page)
  await menu(page, "Modüller").getByRole("link", { name: "Bugün" }).click()
  await expect(page).toHaveURL(/\/today\//)
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("the phone bar keeps the current module in sight", async ({ page }) => {
  test.skip(!isPhone(page), "Desktops show every module")
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/system/settings")
  await expect(
    menu(page, "Modüller").getByRole("link", { name: "Sistem" })
  ).toBeInViewport({ ratio: 0.9 })
  await expect(
    menu(page, "Sayfalar").getByRole("link", { name: "Ayarlar" })
  ).toBeInViewport({ ratio: 0.9 })
})

test("theme and contrast are chosen in the header and kept", async ({
  page,
}) => {
  await signIn(page, pro, "management")
  const html = page.locator("html")
  await page.getByRole("button", { name: "Tema" }).click()
  await page.getByRole("menuitemradio", { name: "Açık" }).click()
  await expect(html).toHaveClass(/light/)
  await page.getByRole("button", { name: "Tema" }).click()
  await page.getByRole("menuitemcheckbox", { name: "Yüksek kontrast" }).click()
  await expect(html).toHaveAttribute("data-contrast", "high")
  await page.reload()
  await expect(html).toHaveClass(/light/)
  await expect(html).toHaveAttribute("data-contrast", "high")
})

test("the bell opens the notification panel", async ({ page }) => {
  await signIn(page, pro, "management")
  await page.getByRole("button", { name: "Bildirimler" }).click()
  const panel = page.getByRole("dialog")
  await expect(panel).toContainText("Yeni bildirim yok")
  await panel.getByRole("button", { name: "Kapat" }).last().click()
  await expect(panel).toBeHidden()
})
