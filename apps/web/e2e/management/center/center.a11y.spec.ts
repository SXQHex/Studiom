import { expect, test } from "@playwright/test"

import { axeViolations, overlaysSettled, sheetSettled } from "../../support/axe"
import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

const pages = [
  ["today/today", "Bugünün programı"],
  ["program/calendar", "Ders programı"],
  ["program/sessions/ses_kadikoy_0024", "Reformer pilates"],
  ["program/privateRequests", "Özel seans talepleri"],
  ["program/waitlists", "Bekleme listeleri"],
  ["people/members", "Üyeler"],
  ["people/inbox", "Gelen kutusu"],
] as const

for (const [path, heading] of pages) {
  test(`${heading} has no WCAG 2.2 AA violations`, async ({ page }) => {
    await freezeClock(page)
    await signIn(page, "Pro sahibi (Ritim)", "management")
    await page.goto(`/management/center/${path}`)
    await expect(
      page.getByRole("heading", { level: 1, name: heading })
    ).toBeVisible()
    // Lists load after the heading; wait until no skeleton is left.
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
    expect(await axeViolations(page)).toEqual([])
  })
}

test("a member profile and the session dialogs have no violations", async ({
  page,
}) => {
  await freezeClock(page)
  await signIn(page, "Pro sahibi (Ritim)", "management")
  await page.goto("/management/center/people/members")
  await page
    .getByRole("grid", { name: "Üyeler" })
    .getByRole("rowheader")
    .first()
    .getByRole("link")
    .click()
  await expect(page.getByRole("heading", { name: "Belgeler" })).toBeVisible()
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  expect(await axeViolations(page)).toEqual([])

  await page.goto("/management/center/program/calendar")
  await page.getByRole("button", { name: "Seans ekle" }).click()
  const sheet = page.getByRole("dialog", { name: "Seri oluştur" })
  await expect(sheet).toHaveCSS("opacity", "1")
  // The dialog sits inside the sheet panel; the panel is what fades in.
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()

  // The session sheet of an upcoming session (target `#oc-sheet`).
  await page.locator(".ev:not(.ev-past):not(.ev-cx)").first().click()
  const summary = page.getByRole("dialog")
  await expect(summary.getByRole("button", { name: "Düzenle" })).toBeVisible()
  await expect(summary).toHaveCSS("opacity", "1")
  // The dialog sits inside the sheet panel; the panel is what fades in.
  await sheetSettled(page)
  await overlaysSettled(page)
  expect(await axeViolations(page)).toEqual([])
})
