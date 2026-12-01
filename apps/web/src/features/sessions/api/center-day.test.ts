import { CalendarDate } from "@internationalized/date"
import { describe, expect, it } from "vitest"

import {
  centerToday,
  centerWindow,
  firstWeekday,
  regionalLocale,
  weekStart,
} from "./center-day"

describe("center days", () => {
  it("reads today in the center's zone, not the device's", () => {
    // 23:30 in New York is already the next day in Istanbul.
    const now = new Date("2026-11-05T04:30:00Z")
    expect(centerToday(now, "Europe/Istanbul").toString()).toBe("2026-11-05")
    expect(centerToday(now, "America/New_York").toString()).toBe("2026-11-04")
  })

  it("bounds a local day in UTC", () => {
    const day = new CalendarDate(2026, 11, 4)
    expect(centerWindow(day, "Europe/Istanbul")).toEqual({
      from: "2026-11-03T21:00:00.000Z",
      to: "2026-11-04T21:00:00.000Z",
    })
  })

  it("keeps a day across a summer time change 23 hours long", () => {
    const window = centerWindow(new CalendarDate(2026, 3, 29), "Europe/Berlin")
    expect(Date.parse(window.to) - Date.parse(window.from)).toBe(23 * 3_600_000)
  })

  it("starts weeks on Monday unless a locale says otherwise", () => {
    const sunday = new CalendarDate(2026, 11, 8)
    expect(weekStart(sunday).toString()).toBe("2026-11-02")
    expect(weekStart(sunday, "tr-TR").toString()).toBe("2026-11-02")
    expect(weekStart(sunday, "en-US").toString()).toBe("2026-11-08")
    expect(weekStart(sunday, "en-GB").toString()).toBe("2026-11-02")
  })

  it("gives the grid the weekday a locale's week opens with", () => {
    expect(firstWeekday("tr-TR")).toBe(1)
    expect(firstWeekday("en-US")).toBe(0)
  })

  it("takes the reader's region for the app's language", () => {
    expect(regionalLocale("en", ["tr-TR", "en-GB"])).toBe("en-GB")
    expect(regionalLocale("tr", ["en-US"])).toBe("tr")
  })
})
