import { expect, test } from "@playwright/test"

import { signIn } from "../support/sign-in"

test("the owner invites a manager, makes them an owner, and cannot leave the team ownerless", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/system/team")
  const table = page.getByRole("grid", { name: "Platform ekibi" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)

  await page.getByRole("button", { name: "Kişi davet et" }).click()
  const invite = page.getByRole("dialog", {
    name: "Platform ekibine kişi ekle",
  })
  await invite.getByLabel("Ad", { exact: true }).fill("Ali")
  await invite.getByLabel("Soyad").fill("Can")
  await invite.getByLabel("E-posta").fill("ali.can@example.com")
  await invite.getByRole("button", { name: "Davet et" }).click()
  await expect(invite).toBeHidden()
  const ali = table.getByRole("row", { name: /Ali Can/ })
  await expect(ali).toContainText("Platform yöneticisi")
  await expect(ali).toContainText("Davet bekliyor")

  // The only owner cannot step down.
  await table.getByRole("row", { name: /Deniz Aydın/ }).click()
  const deniz = page.getByRole("dialog", { name: "Deniz Aydın" })
  await deniz.getByRole("radio", { name: "Platform yöneticisi" }).click()
  await deniz.getByRole("button", { name: "Rolü kaydet" }).click()
  await expect(deniz).toContainText("Ekipte en az bir sahip kalmalı.")
  await page.keyboard.press("Escape")
  await expect(deniz).toBeHidden()

  await ali.click()
  const sheet = page.getByRole("dialog", { name: "Ali Can" })
  await sheet.getByRole("radio", { name: "Platform sahibi" }).click()
  await sheet.getByRole("button", { name: "Rolü kaydet" }).click()
  await expect(ali).toContainText("Platform sahibi")
  await sheet.getByRole("button", { name: "Ekipten çıkar" }).click()
  const remove = page.getByRole("dialog", { name: "Ekipten çıkarılsın mı?" })
  await remove.getByRole("button", { name: "Ekipten çıkar" }).click()
  await expect(table.getByRole("rowheader")).toHaveCount(2)
})

test("an owner who leaves the team leaves the Platform shell too", async ({
  page,
}) => {
  await signIn(page, "Platform sahibi, Mavi Hareket", "platform")
  await page.goto("/platform/system/team")
  const table = page.getByRole("grid", { name: "Platform ekibi" })

  await table.getByRole("row", { name: /Selin Koç/ }).click()
  const selin = page.getByRole("dialog", { name: "Selin Koç" })
  await selin.getByRole("radio", { name: "Platform sahibi" }).click()
  await selin.getByRole("button", { name: "Rolü kaydet" }).click()
  await expect(table.getByRole("row", { name: /Selin Koç/ })).toContainText(
    "Platform sahibi"
  )
  await page.keyboard.press("Escape")
  await expect(selin).toBeHidden()

  await table.getByRole("row", { name: /Deniz Aydın/ }).click()
  const deniz = page.getByRole("dialog", { name: "Deniz Aydın" })
  await deniz.getByRole("button", { name: "Ekipten çıkar" }).click()
  const remove = page.getByRole("dialog", { name: "Ekipten çıkarılsın mı?" })
  await remove.getByRole("button", { name: "Ekipten çıkar" }).click()
  // Another of the person's shells opens instead.
  await expect(page).not.toHaveURL(/\/platform/)
})

test("a manager sees the team but changes nothing", async ({ page }) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/system/team")
  const table = page.getByRole("grid", { name: "Platform ekibi" })
  await expect(table.getByRole("rowheader")).toHaveCount(2)
  await expect(page.getByRole("button", { name: "Kişi davet et" })).toHaveCount(
    0
  )
  await table.getByRole("row", { name: /Deniz Aydın/ }).click()
  const sheet = page.getByRole("dialog", { name: "Deniz Aydın" })
  await expect(sheet).toContainText(
    "Rolü ve ekibi yalnız Platform sahibi değiştirir."
  )
  await expect(
    sheet.getByRole("button", { name: "Ekipten çıkar" })
  ).toHaveCount(0)
})
