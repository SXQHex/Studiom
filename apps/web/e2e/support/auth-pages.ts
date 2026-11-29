import { expect, type Page } from "@playwright/test"

/** Every auth screen with the way to reach it and the heading that marks it ready. */
export const authPages: {
  name: string
  heading: string
  open: (page: Page) => Promise<void>
}[] = [
  {
    name: "forgot",
    heading: "Parolanı mı unuttun?",
    open: async (page) => {
      await page.goto("/auth/forgot")
    },
  },
  {
    name: "reset",
    heading: "Yeni parola belirle",
    open: async (page) => {
      await page.goto("/auth/reset?token=ornek")
    },
  },
  {
    name: "mfa",
    heading: "İki adımlı doğrulama",
    open: async (page) => {
      await page.goto("/auth/login")
      await page
        .getByLabel("E-posta", { exact: true })
        .fill("selin.koc@example.com")
      await page.getByLabel("Parola", { exact: true }).fill("herhangi")
      await page.getByRole("button", { name: "Giriş yap", exact: true }).click()
    },
  },
  {
    name: "step-up",
    heading: "Yeniden doğrulama",
    open: async (page) => {
      await page.goto("/auth/login")
      await page.getByRole("button", { name: "Platform yöneticisi" }).click()
    },
  },
  {
    name: "invite",
    heading: "Daveti kabul et",
    open: async (page) => {
      await page.goto("/auth/invite?token=ornek-davet")
    },
  },
  {
    name: "invite-signed-in",
    heading: "Daveti kabul et",
    open: async (page) => {
      await page.goto("/auth/login")
      await page.getByRole("button", { name: /Ece/ }).click()
      await page.waitForURL(/\/me\//)
      // The shell is still loading: a goto now would be interrupted by it.
      await page.waitForLoadState("networkidle")
      await page.goto("/auth/invite?token=hesapli-davet")
    },
  },
  {
    name: "invite-expired",
    heading: "Davetin süresi dolmuş",
    open: async (page) => {
      await page.goto("/auth/invite-expired")
    },
  },
  {
    name: "no-access",
    heading: "Erişimin yok",
    open: async (page) => {
      await page.goto("/auth/no-access")
    },
  },
  {
    name: "account-deleted",
    heading: "Hesabın silindi",
    open: async (page) => {
      await page.goto("/auth/account-deleted")
    },
  },
]

/** Opens one of the screens and waits for it. */
export async function openAuthPage(
  page: Page,
  target: (typeof authPages)[number]
) {
  await target.open(page)
  await expect(
    page.getByRole("heading", { level: 1, name: target.heading })
  ).toBeVisible()
}
