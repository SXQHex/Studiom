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

test("a wrong e-mail is refused with a message", async ({ page }) => {
  await page.goto("/auth/login")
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
  await expect(heading(page, "Hesabını oluştur")).toBeVisible()

  // The block relies on the browser's own validation: nothing is sent.
  await fill(page, "Ad soyad", "Lale")
  await press(page, "Hesap oluştur")
  await expect(heading(page, "Hesabını oluştur")).toBeVisible()
  await expect(page.getByLabel("Ad soyad")).toHaveJSProperty(
    "validity.patternMismatch",
    true
  )

  await fill(page, "Ad soyad", "Lale Aksoy")
  await fill(page, "E-posta", "lale@example.com")
  await fill(page, "Parola", "dans-gecesi")
  await fill(page, "Parola tekrar", "dans-gunleri")
  await press(page, "Hesap oluştur")
  await expect(page.getByLabel("Parola tekrar")).toHaveJSProperty(
    "validationMessage",
    "Parolalar aynı değil."
  )
  await fill(page, "Parola tekrar", "dans-gecesi")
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

test("sign in links to the forgotten password address", async ({ page }) => {
  await page.goto("/auth/login")
  await expect(
    page.getByRole("link", { name: "Parolanı mı unuttun?" })
  ).toHaveAttribute("href", "/auth/forgot")
})

test("a verification link that does not work says so", async ({ page }) => {
  await page.goto("/auth/verify?token=unknown")
  await press(page, "E-postayı doğrula")
  await expect(heading(page, "Bağlantı geçersiz")).toBeVisible()
})
