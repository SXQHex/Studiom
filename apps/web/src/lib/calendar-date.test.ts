import { describe, expect, test } from "vitest"

import { formatCalendarDate } from "./calendar-date"

describe("formatCalendarDate", () => {
  test("keeps the day whatever the device's time zone", () => {
    expect(formatCalendarDate("2027-01-01", "tr")).toBe("1 Oca 2027")
    expect(formatCalendarDate("2027-04-23", "en", "full")).toBe(
      "Friday, April 23, 2027"
    )
  })
})
