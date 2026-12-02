import type { Locator, Page } from "@playwright/test"

/** Helpers for the react-aria fields that replaced the browser's own boxes (S24). */
type Scope = Page | Locator

const escape = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** A react-aria Select: its trigger is named "<chosen value> <label>". */
export function selectField(scope: Scope, label: string | RegExp) {
  const name =
    typeof label === "string"
      ? new RegExp(`${escape(label)}$`)
      : new RegExp(`${label.source}$`)
  return scope.getByRole("button", { name })
}

/** Opens the select named `label` and picks the option `option`. */
export async function pick(
  scope: Scope,
  label: string | RegExp,
  option: string
) {
  const trigger = selectField(scope, label)
  await trigger.click()
  await trigger
    .page()
    .getByRole("option", { name: option, exact: true })
    .click()
}

/** A react-aria date or time field: a group named by its label. */
export function dateField(scope: Scope, label: string) {
  return scope.getByRole("group", { name: label, exact: true })
}

/** Types an ISO date ("2026-11-12") into a Turkish date field (gün.ay.yıl). */
export async function setDate(field: Locator, iso: string) {
  const [year = "", month = "", day = ""] = iso.split("-")
  await field.getByRole("spinbutton").first().click()
  await field.page().keyboard.type(`${day}${month}${year}`)
}

/** Types "20:30" into a 24-hour time field. */
export async function setTime(field: Locator, time: string) {
  await field.getByRole("spinbutton").first().click()
  await field.page().keyboard.type(time.replace(":", ""))
}
