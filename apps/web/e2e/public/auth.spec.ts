import { expect, test, type Locator, type Page } from "@playwright/test"

import { enterCode } from "../support/sign-in"

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name })

const fill = (page: Page, label: string, value: string) =>
  page.getByLabel(label, { exact: true }).fill(value)

const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click()

async function clickTimes(button: Locator, times: number): Promise<void> {
  if (times === 0) return
  await button.click()
  await clickTimes(button, times - 1)
}

test("a shell sends a signed-out visitor to sign in", async ({ page }) => {
  await page.goto("/management/center/program/calendar")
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

test("a new account is verified and has no access yet", async ({ page }) => {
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
  await fill(page, "Parola", "Dans-Gecesi-1")
  await fill(page, "Parola tekrar", "Dans-Gunleri-1")
  // The terms are required: nothing is sent without them.
  await press(page, "Hesap oluştur")
  await expect(heading(page, "Hesabını oluştur")).toBeVisible()
  await expect(page.getByRole("checkbox")).toHaveJSProperty(
    "validity.valueMissing",
    true
  )
  await acceptTerms(page)
  await press(page, "Hesap oluştur")
  // The form's schema refuses a second box that does not repeat the first.
  await expect(page.getByLabel("Parola tekrar")).toHaveAccessibleDescription(
    /Parolalar aynı değil\./
  )
  await fill(page, "Parola tekrar", "Dans-Gecesi-1")
  await press(page, "Hesap oluştur")

  await expect(heading(page, "E-postanı kontrol et")).toBeVisible()
  await press(page, "Yeniden gönder")
  await expect(page.getByRole("status")).toHaveText(
    "Bağlantı yeniden gönderildi."
  )
  await page.getByRole("link", { name: "Bağlantıyı aç (örnek veri)" }).click()
  await press(page, "E-postayı doğrula")

  await expect(page).toHaveURL(/\/auth\/no-access$/)
  await expect(heading(page, "Erişimin yok")).toBeVisible()
  await press(page, "Organizasyona haber ver")
  await expect(page.getByRole("status")).toHaveText(
    "Organizasyona haber verildi."
  )
})

for (const weak of ["dans-gecesi-1", "DANS-GECESI-1", "Dans-Gecesi"]) {
  test(`the browser refuses the password ${weak}`, async ({ page }) => {
    await page.goto("/auth/signup")
    const password = page.getByLabel("Parola", { exact: true })
    await password.fill(weak)
    await expect(password).toHaveJSProperty("validity.patternMismatch", true)
    // Turkish capitals and small letters count.
    await password.fill("İlkGece1")
    await expect(password).toHaveJSProperty("validity.valid", true)
  })
}

test("a forgotten password is replaced through the link", async ({ page }) => {
  await page.goto("/auth/login")
  await page.getByRole("link", { name: "Parolanı mı unuttun?" }).click()
  await expect(heading(page, "Parolanı mı unuttun?")).toBeVisible()
  await fill(page, "E-posta", "ece.sahin@example.com")
  await press(page, "Bağlantı gönder")
  await expect(heading(page, "E-postanı kontrol et")).toBeVisible()
  await page.getByRole("link", { name: "Bağlantıyı aç (örnek veri)" }).click()

  await fill(page, "Yeni parola", "Yeni-Parola-1")
  await fill(page, "Parola tekrar", "Yeni-Parola-1")
  await press(page, "Parolayı kaydet")
  await expect(heading(page, "Parolan güncellendi")).toBeVisible()

  await page.getByRole("link", { name: "Giriş yap" }).click()
  await fill(page, "E-posta", "ece.sahin@example.com")
  await fill(page, "Parola", "Yeni-Parola-1")
  await press(page, "Giriş yap")
  await expect(page).toHaveURL(/\/me\/home$/)
})

test("a Platform account passes the second factor twice", async ({ page }) => {
  await page.goto("/auth/login")
  await fill(page, "E-posta", "selin.koc@example.com")
  await fill(page, "Parola", "herhangi")
  await press(page, "Giriş yap")
  await expect(heading(page, "İki adımlı doğrulama")).toBeVisible()

  await fill(page, "Doğrulama kodu", "000000")
  await press(page, "Doğrula")
  await expect(page.getByRole("alert")).toHaveText(
    "Kod geçersiz ya da süresi doldu."
  )
  await press(page, "Kurtarma kodu kullan")
  await fill(page, "Kurtarma kodu", "abcd-1234")
  await press(page, "Doğrula")

  // Entering Platform asks again (ADR-001).
  await expect(heading(page, "Yeniden doğrulama")).toBeVisible()
  await enterCode(page)
  await expect(page).toHaveURL(/\/platform\//)
})

test("five wrong codes end the sign-in", async ({ page }) => {
  await page.goto("/auth/login")
  await page.getByRole("button", { name: "Platform yöneticisi" }).click()
  await expect(heading(page, "Yeniden doğrulama")).toBeVisible()
  const code = page.getByLabel("Doğrulama kodu", { exact: true })
  const submit = page.getByRole("button", { name: "Doğrula", exact: true })
  await code.fill("000000")
  // A click waits until the button is enabled again.
  await clickTimes(submit, 5)
  await expect(heading(page, "Çok fazla hatalı kod")).toBeVisible()
})

async function acceptTerms(page: Page) {
  await page.locator('[data-slot="checkbox"]').click()
  await expect(page.getByRole("checkbox")).toBeChecked()
}

const link = (page: Page, name: string) =>
  page.getByRole("link", { name, exact: true })

test("a signed-out visitor is asked to sign in or sign up, nothing more", async ({
  page,
}) => {
  await page.goto("/auth/invite?token=ornek-davet")
  await expect(heading(page, "Daveti kabul et")).toBeVisible()
  // The link tells nothing about the invitation or about any account.
  await expect(page.getByRole("textbox")).toHaveCount(0)
  await expect(link(page, "Giriş yap")).toBeVisible()
  await expect(link(page, "Hesap oluştur")).toBeVisible()
})

test("an account that exists signs in, returns to the invitation and accepts", async ({
  page,
}) => {
  await page.goto("/auth/invite?token=hesapli-davet")
  await link(page, "Giriş yap").click()
  await expect(
    page.getByText("Daveti kabul etmek için hesabına giriş yap.")
  ).toBeVisible()
  await fill(page, "E-posta", "ece.sahin@example.com")
  await fill(page, "Parola", "herhangi")
  await press(page, "Giriş yap")

  await expect(page).toHaveURL(/\/auth\/invite\?token=hesapli-davet$/)
  await expect(page.getByLabel("E-posta")).toHaveValue("ece.sahin@example.com")
  await expect(page.getByLabel("Ad soyad")).toHaveValue("Ece Şahin")
  await press(page, "Daveti kabul et")
  await expect(heading(page, "Davet kabul edildi")).toBeVisible()
  await expect(
    page.getByText("Nefes Yoga organizasyonuna erişimin hesabına bağlandı.")
  ).toBeVisible()
  await press(page, "Hesabıma git")
  await expect(page).toHaveURL(/\/me\/home$/)
})

test("an address without an account signs up, verifies and accepts", async ({
  page,
}) => {
  await page.goto("/auth/invite?token=ornek-davet")
  await link(page, "Hesap oluştur").click()
  await expect(page).toHaveURL(/\/auth\/signup\?invite=ornek-davet$/)
  await expect(
    page.getByText("Daveti kabul etmek için hesap oluştur.")
  ).toBeVisible()
  await fill(page, "Ad soyad", "Yaren Acar")
  await fill(page, "E-posta", "yaren.acar@example.com")
  await fill(page, "Parola", "Dans-Gecesi-1")
  await fill(page, "Parola tekrar", "Dans-Gecesi-1")
  await acceptTerms(page)
  await press(page, "Hesap oluştur")
  await page.getByRole("link", { name: "Bağlantıyı aç (örnek veri)" }).click()
  await press(page, "E-postayı doğrula")

  // Verified in the same tab: back to the invitation.
  await expect(page).toHaveURL(/\/auth\/invite\?token=ornek-davet$/)
  await expect(page.getByLabel("E-posta")).toHaveValue("yaren.acar@example.com")
  await press(page, "Daveti kabul et")
  await expect(heading(page, "Davet kabul edildi")).toBeVisible()
  await press(page, "Hesabıma git")
  await expect(page).toHaveURL(/\/me\/home$/)
})

test("another account that is signed in is refused and can switch", async ({
  page,
}) => {
  await page.goto("/auth/login")
  await page.getByRole("button", { name: /Pro sahibi/ }).click()
  await expect(page).toHaveURL(/\/management/)
  await page.waitForLoadState("networkidle")

  await page.goto("/auth/invite?token=hesapli-davet")
  await expect(page.getByLabel("E-posta")).toHaveValue(
    "mert.yilmaz@example.com"
  )
  await press(page, "Daveti kabul et")
  await expect(page.getByRole("alert")).toContainText("Davet kullanılamıyor")
  await link(page, "Bağlantı hakkında yardım").click()
  await expect(page).toHaveURL(/\/auth\/invite-expired$/)

  await page.goBack()
  await press(page, "Başka hesapla giriş yap")
  await expect(page).toHaveURL(/\/auth\/login\?invite=hesapli-davet$/)
  // Let the sign-out navigation settle before the next one starts.
  await expect(heading(page, "Hesabına giriş yap")).toBeVisible()
  await page.waitForLoadState("networkidle")
  // Signed out: the shells ask to sign in again.
  await page.goto("/management/center/program/calendar")
  await expect(page).toHaveURL(/\/auth\/login$/)
})

test("signing in as another account from the invitation is refused on accept", async ({
  page,
}) => {
  await page.goto("/auth/invite?token=hesapli-davet")
  await link(page, "Giriş yap").click()
  await fill(page, "E-posta", "mert.yilmaz@example.com")
  await fill(page, "Parola", "herhangi")
  await press(page, "Giriş yap")
  await expect(page).toHaveURL(/\/auth\/invite\?token=hesapli-davet$/)
  await expect(page.getByLabel("E-posta")).toHaveValue(
    "mert.yilmaz@example.com"
  )
  await press(page, "Daveti kabul et")
  await expect(page.getByRole("alert")).toContainText("Davet kullanılamıyor")
})

test("an expired invitation looks the same until it is accepted", async ({
  page,
}) => {
  await page.goto("/auth/invite?token=suresi-dolmus-davet")
  await expect(heading(page, "Daveti kabul et")).toBeVisible()
  await expect(link(page, "Giriş yap")).toBeVisible()

  await page.goto("/auth/login")
  await page.getByRole("button", { name: /Ece/ }).click()
  await expect(page).toHaveURL(/\/me\//)
  await page.waitForLoadState("networkidle")
  await page.goto("/auth/invite?token=suresi-dolmus-davet")
  await press(page, "Daveti kabul et")
  await expect(page.getByRole("alert")).toContainText("Davet kullanılamıyor")
})

test("the help page of an old link asks the organization", async ({ page }) => {
  await page.goto("/auth/invite-expired")
  await press(page, "Organizasyona haber ver")
  await expect(page.getByRole("status")).toHaveText(
    "Organizasyona haber verildi."
  )
  await page.getByRole("link", { name: "Girişe dön" }).click()
  await expect(page).toHaveURL(/\/auth\/login$/)
})

test("Google opens an account on sign-up only", async ({ page }) => {
  await page.goto("/auth/login")
  await press(page, "Google ile giriş yap")
  await expect(page.getByRole("alert")).toHaveText(
    "Bu Google hesabıyla kayıtlı bir hesap yok. Önce hesap oluştur."
  )
  await page.getByRole("link", { name: "Hesap oluştur" }).click()
  // Google opens the account at once, so the terms come first.
  await press(page, "Google ile kayıt ol")
  await expect(heading(page, "Hesabını oluştur")).toBeVisible()
  await expect(page.getByRole("checkbox")).toHaveJSProperty(
    "validity.valueMissing",
    true
  )
  await acceptTerms(page)
  await press(page, "Google ile kayıt ol")
  await expect(page).toHaveURL(/\/auth\/no-access$/)
})

test("the link to the terms leads nowhere yet", async ({ page }) => {
  await page.goto("/auth/signup")
  const terms = page.getByRole("link", { name: "Kullanım şartlarını" })
  await expect(terms).toHaveAttribute("href", "/terms")
  await expect(terms).toHaveAttribute("target", "_blank")
  await page.goto("/terms")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Sayfa bulunamadı"
  )
})

const sampleUsers = [
  ["Deniz Aydın", "auth/step-up"],
  ["Selin Koç", "auth/step-up"],
  ["Ayşe Demir", "management/"],
  ["Mert Yılmaz", "management/"],
  ["Ayşe Yılmaz", "management/"],
  ["Mehmet Kara", "management/"],
  ["Zeynep Arı", "management/"],
  ["Zeynep Arslan", "management/"],
  ["Can Öztürk", "me/"],
  ["İpek Şen", "me/"],
  ["Ece Şahin", "me/"],
  ["Cem Tekin", "management/"],
] as const

for (const [name, destination] of sampleUsers) {
  test(`${name} signs in and lands on ${destination}`, async ({ page }) => {
    await page.goto("/auth/login")
    await page.getByRole("button", { name }).click()
    await expect(page).toHaveURL(new RegExp(`/${destination}`))
  })
}

test("a verification link that does not work says so", async ({ page }) => {
  await page.goto("/auth/verify?token=unknown")
  await press(page, "E-postayı doğrula")
  await expect(heading(page, "Bağlantı geçersiz")).toBeVisible()
})
