import { expect, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/today/today")
})

test("attendance of a finished session needs a reason and names who took it", async ({
  page,
}) => {
  // The morning reformer class ended within the last three hours; its attendance waits.
  await page.goto("/management/center/program/sessions/ses_kadikoy_0024")
  const panel = page.getByRole("tabpanel", { name: "Yoklama" })
  await expect(panel).toContainText("Seans bitti. Değişiklik için gerekçe yaz.")
  await expect(panel).toContainText("0 geldi, 0 gelmedi, 4 bekliyor")
  const marks = panel.getByRole("radio", { name: "Geldi" })
  await expect(marks.first()).toBeDisabled()

  await panel
    .getByRole("textbox", { name: "Düzeltme gerekçesi" })
    .fill("Kağıt listeden aktarıldı")
  await panel.getByRole("radio", { name: "Gelmedi" }).first().click()
  await expect(panel).toContainText("0 geldi, 1 gelmedi, 3 bekliyor")
  // Each mark records who took it.
  await expect(panel.getByText(/ aldı$/)).toHaveCount(1)
  // After the end every mark is a correction: there is no "all came" shortcut.
  await expect(
    panel.getByRole("button", { name: "Kalanların hepsi geldi" })
  ).toHaveCount(0)
  await marks.nth(1).click()
  await marks.nth(2).click()
  await marks.nth(3).click()
  await expect(panel).toContainText("3 geldi, 1 gelmedi, 0 bekliyor")
})

test("the next session shows its people and takes a new participant", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Seansı aç" }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Salsa" })
  ).toBeVisible()
  await page.getByRole("tab", { name: /Katılımcılar/ }).click()
  const panel = page.getByRole("tabpanel", { name: /Katılımcılar/ })
  await expect(panel).toContainText("20 / 24 yer dolu")

  await panel.getByRole("button", { name: "Katılımcı ekle" }).click()
  const dialog = page.getByRole("dialog", { name: "Katılımcı ekle" })
  await dialog.getByRole("searchbox").fill("ay")
  const matches = dialog.getByRole("list", { name: "Eşleşen üyeler" })
  await expect(matches.getByRole("listitem").first()).toBeVisible()
})

test("a manager edits and cancels a session from its page", async ({
  page,
}) => {
  await page.getByRole("link", { name: "Seansı aç" }).click()
  await page.getByRole("button", { name: "Seansı düzenle" }).click()
  const edit = page.getByRole("dialog", { name: "Seansı düzenle" })
  await expect(edit).toBeVisible()
  await edit.getByRole("button", { name: "Vazgeç" }).click()
  await expect(edit).toBeHidden()

  await page.getByRole("button", { name: "Seansı iptal et" }).click()
  const cancel = page.getByRole("dialog", { name: "Seans iptal edilsin mi?" })
  await cancel.getByRole("textbox", { name: "Gerekçe" }).fill("Eğitmen hasta")
  await cancel.getByRole("button", { name: "İptal et" }).click()
  await expect(cancel).toBeHidden()
  await expect(page.getByText("İptal gerekçesi: Eğitmen hasta")).toBeVisible()
})
