import { expect, test, type Page } from "@playwright/test"

import { showMenu, signIn } from "./support/sign-in"

/** The help link at the shell's foot: the rail on a desktop, the bottom bar on a phone. */
async function openHelp(page: Page, shell: string) {
  if (shell === "management") await showMenu(page)
  await page.getByRole("link", { name: "Yardım" }).first().click()
  await expect(page).toHaveURL(new RegExp(`/${shell}/help$`))
  await expect(
    page.getByRole("heading", { level: 1, name: "Yardım" })
  ).toBeVisible()
  // On a phone the menu drawer closes with the choice.
  await expect(page.getByRole("dialog")).toHaveCount(0)
}

for (const [user, shell] of [
  ["Platform yöneticisi", "platform"],
  ["Pro sahibi (Ritim)", "management"],
  ["Üye, iki organizasyonda", "me"],
] as const) {
  test(`${shell} opens the shared help page from its foot`, async ({
    page,
  }) => {
    await signIn(page, user, shell)
    await openHelp(page, shell)
    await expect(page.getByRole("link", { name: /@/ })).toBeVisible()
    // Every group is a region named by its heading.
    await expect(
      page.getByRole("region", { name: "Hesap ve alanlar" })
    ).toBeVisible()
  })
}

test("the questions filter by every word, and say so when none fits", async ({
  page,
}) => {
  await signIn(page, "Platform yöneticisi", "platform")
  await page.goto("/platform/help")
  const search = page.getByLabel("Sorularda ara")
  await search.fill("koyu tema")
  const questions = page.locator("[data-slot=accordion-trigger]")
  await expect(questions).toHaveCount(1)
  await questions.click()
  await expect(page.getByText("Sistem, Açık ya da Koyu")).toBeVisible()

  await search.fill("bulunmayan kelime")
  await expect(page.getByText("Aramana uygun soru yok.")).toBeVisible()
})
