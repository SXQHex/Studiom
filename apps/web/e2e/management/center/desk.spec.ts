import { expect, test } from "@playwright/test"

import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

test.beforeEach(async ({ page }) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
})

test("a private request is accepted, answered with a time or declined", async ({
  page,
}) => {
  await page.goto("/management/center/program/privateRequests")
  const requests = page
    .getByRole("list", { name: "Özel seans talepleri" })
    .getByRole("listitem")
  const pending = requests.filter({ hasText: "Yanıt bekliyor" })
  await expect(pending).toHaveCount(2)

  await pending
    .first()
    .getByRole("button", { name: "Seçili saati kabul et" })
    .click()
  await expect(pending).toHaveCount(1)
  await expect(requests.filter({ hasText: "Kabul edildi" })).toHaveCount(2)

  await pending.first().getByRole("button", { name: "Reddet" }).click()
  const decline = page.getByRole("dialog", { name: "Talep reddedilsin mi?" })
  await decline.getByRole("textbox").fill("Eğitmen bu hafta dolu")
  await decline.getByRole("button", { name: "Reddet" }).click()
  await expect(decline).toBeHidden()
  await expect(pending).toHaveCount(0)
  await expect(page.getByText("Yanıt: Eğitmen bu hafta dolu")).toBeVisible()
})

test("a waitlisted member is offered a place for the chosen time", async ({
  page,
}) => {
  await page.goto("/management/center/program/waitlists")
  await page.getByRole("button", { name: /Teklif süresi/ }).click()
  await page.getByRole("option", { name: "2 saat", exact: true }).click()
  const row = page
    .getByRole("grid", { name: "Bekleme listeleri" })
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: "Yer teklif et" }) })
    .first()
  const name = await row.getByRole("rowheader").textContent()
  await row.getByRole("button", { name: "Yer teklif et" }).click()
  const offered = page.getByRole("row", { name: name ?? "" })
  await expect(offered).toContainText(/Teklif edildi, [12] sa \d+ dk kaldı/)
  await expect(
    offered.getByRole("button", { name: "Yer teklif et" })
  ).toHaveCount(0)
})

test("members are searched, filtered and opened", async ({ page }) => {
  await page.goto("/management/center/people/members")
  const table = page.getByRole("grid", { name: "Üyeler" })
  await page.getByRole("radio", { name: "Davet edildi" }).click()
  await expect(table.getByRole("row").nth(1)).toContainText("Davet edildi")
  await table
    .getByRole("button", { name: /için daveti yeniden gönder$/ })
    .first()
    .click()
  await expect(page.getByText("Davet gönderildi")).toBeVisible()

  await page.getByRole("radio", { name: "Tümü" }).click()
  await page.getByRole("searchbox", { name: "Kişi ara" }).fill("zzzz")
  await expect(page.getByText("Aramaya uyan kimse yok")).toBeVisible()
  await page.getByRole("searchbox", { name: "Kişi ara" }).fill("")
  const first = table.getByRole("rowheader").first().getByRole("link")
  const name = (await first.textContent()) ?? ""
  await first.click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Haklar" })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Belgeler" })).toBeVisible()
})

test("an inbox message is read when opened and can be archived", async ({
  page,
}) => {
  await page.goto("/management/center/people/inbox")
  const folders = page.getByRole("radiogroup", { name: "Klasörler" })
  await expect(folders.getByRole("radio", { name: "Gelen 4" })).toBeChecked()
  const messages = page.getByRole("listbox", { name: "Gelen" })
  const unread = messages.getByRole("option").filter({ hasText: "Okunmadı" })
  const subject = "Paket yenileme"
  await messages.getByRole("option", { name: new RegExp(subject) }).click()
  await expect(page.getByRole("heading", { name: subject })).toBeVisible()
  await page.getByRole("button", { name: "Arşivle" }).click()
  await expect(unread).toHaveCount(3)
  await expect(folders.getByRole("radio", { name: "Gelen 3" })).toBeVisible()
  await expect(
    messages.getByRole("option", { name: new RegExp(subject) })
  ).toHaveCount(0)
  await folders.getByRole("radio", { name: "Arşiv" }).click()
  await expect(
    page
      .getByRole("listbox", { name: "Arşiv" })
      .getByRole("option", { name: new RegExp(subject) })
  ).toBeVisible()
})
