import { expect, type Page } from "@playwright/test"

/** Passes the second factor with the sample code of mock mode. */
export async function enterCode(page: Page) {
  await page.getByLabel("Doğrulama kodu", { exact: true }).fill("123456")
  await page.getByRole("button", { name: "Doğrula", exact: true }).click()
}

/** Signs in through the sample user list, the way the app offers it (ADR-007). */
export async function signIn(page: Page, user: string, shell: string) {
  await page.goto("/auth/login")
  await page.getByRole("button", { name: user }).click()
  if (shell === "platform") {
    // The Platform shell asks for the second factor again (ADR-001).
    await expect(page).toHaveURL(/\/auth\/step-up$/)
    await enterCode(page)
  }
  await expect(page).toHaveURL(new RegExp(`/${shell}/`))
  // The shell's own address redirects once more; the heading marks the end.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
}

export function isPhone(page: Page) {
  return (page.viewportSize()?.width ?? 0) < 768
}

/** In Yönetim a phone keeps the sidebar in a drawer: opens it when it is closed. */
export async function showMenu(page: Page) {
  if (!isPhone(page)) return
  const modules = page.getByRole("navigation", { name: "Modüller" })
  if (await modules.isVisible()) return
  await page
    .getByRole("button", { name: "Menüyü daralt veya genişlet" })
    .click()
  await expect(modules).toBeVisible()
}

/** Closes the phone drawer, which stays open over the page until dismissed. */
export async function closeMenu(page: Page) {
  if (!isPhone(page)) return
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()
}

/** The visible menu: the sidebar on a desktop, the bars or the drawer on a phone. */
export function menu(page: Page, name: "Modüller" | "Sayfalar") {
  return page.getByRole("navigation", { name })
}
