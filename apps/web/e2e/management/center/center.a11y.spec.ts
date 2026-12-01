import { expect, test } from "@playwright/test"

import { axeViolations } from "../../support/axe"
import { freezeClock } from "../../support/clock"
import { signIn } from "../../support/sign-in"

const pages = [
  ["today/today", "Bugünün programı"],
  ["program/calendar", "Takvim"],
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
  const dialog = page.getByRole("dialog", { name: "Yeni seans" })
  await expect(dialog).toHaveCSS("opacity", "1")
  expect(await axeViolations(page)).toEqual([])
})
