import { expect, test, type Page } from "@playwright/test"

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name })

const fill = (page: Page, label: string, value: string) =>
  page.getByLabel(label, { exact: true }).fill(value)

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click()

test("a shell sends a signed-out visitor to sign in", async ({ page }) => {
  await page.goto("/studio/center/program/calendar")
  await expect(page).toHaveURL(/\/auth\/login$/)
  await expect(
    page.getByRole("list", { name: "Örnek kullanıcılar" })
  ).toBeVisible()
})

test("e-mail and password open the person's shell", async ({ page }) => {
  await page.goto("/auth/login")
  await press(page, "Giriş yap")
  await expect(page.getByText("Geçerli bir e-posta yaz.")).toBeVisible()
  await expect(page.getByLabel("E-posta", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true"
  )

  await fill(page, "E-posta", "yok@example.com")
  await fill(page, "Parola", "herhangi")
  await press(page, "Giriş yap")
  await expect(page.getByRole("alert")).toHaveText(
    "E-posta ya da parola hatalı."
  )
})

test("a new account is verified and has no studio yet", async ({ page }) => {
  await page.goto("/auth/login")
  await page.getByRole("link", { name: "Hesap oluştur" }).click()
  await expect(heading(page, "Hesap oluştur")).toBeVisible()

  await press(page, "Hesap oluştur")
  await expect(
    page.getByText("Devam etmek için kabul etmelisin.")
  ).toBeVisible()

  await fill(page, "Ad", "Lale")
  await fill(page, "Soyad", "Aksoy")
  await fill(page, "E-posta", "lale@example.com")
  await fill(page, "Parola", "kisaparola")
  await expect(page.getByText("Parolada harf ve rakam olmalı.")).toBeVisible()
  await fill(page, "Parola", "dans-gecesi-2026")
  await page.getByText("Kullanım şartlarını").click()
  await expect(page.getByRole("checkbox")).toBeChecked()
  await press(page, "Hesap oluştur")

  await expect(heading(page, "E-postanı kontrol et")).toBeVisible()
  await page.getByRole("link", { name: "Bağlantıyı aç (örnek veri)" }).click()
  await press(page, "E-postayı doğrula")

  await expect(page).toHaveURL(/\/me\/home$/)
  await expect(
    page.getByRole("heading", { name: "Henüz bir stüdyoya bağlı değilsin" })
  ).toBeVisible()
  await expect(
    page
      .getByRole("navigation", { name: "Modüller" })
      .getByRole("link", { name: "Talepler" })
  ).toHaveCount(0)
})

test("a verification link that does not work says so", async ({ page }) => {
  await page.goto("/auth/verify?token=unknown")
  await press(page, "E-postayı doğrula")
  await expect(heading(page, "Bağlantı geçersiz")).toBeVisible()
})
