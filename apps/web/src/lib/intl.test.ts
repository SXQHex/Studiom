import { expect, test } from "vitest"

import { daysUntil, formatDaysFromNow, formatMoney } from "./intl"

test("money is shown in whole units of its currency", () => {
  expect(formatMoney({ amountMinor: 1_000_000, currency: "TRY" }, "tr")).toBe(
    "₺10.000"
  )
})

test("a started day counts as a whole day", () => {
  const now = new Date("2026-11-29T10:00:00Z")
  expect(daysUntil("2026-12-08T09:00:00Z", now)).toBe(9)
  expect(daysUntil("2026-11-29T11:00:00Z", now)).toBe(1)
  expect(daysUntil("2026-11-27T10:00:00Z", now)).toBe(-2)
})

test("days read as relative words", () => {
  expect(formatDaysFromNow(1, "tr")).toBe("yarın")
  expect(formatDaysFromNow(9, "tr")).toBe("9 gün sonra")
})
