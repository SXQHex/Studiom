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

/** The visible menu: the sidebar on a desktop, the bars on a phone. */
export function menu(page: Page, name: "Modüller" | "Sayfalar") {
  return page.getByRole("navigation", { name })
}
