import {
  CalendarDate,
  fromDate,
  getDayOfWeek,
  startOfWeek,
  toCalendarDate,
} from "@internationalized/date"

/** The calendar day an instant falls on at the center, not on the device (ADR-008). */
export function centerToday(now: Date, timeZone: string): CalendarDate {
  return toCalendarDate(fromDate(now, timeZone))
}

/** UTC bounds of `days` local days at the center, starting at `from`. */
export function centerWindow(
  from: CalendarDate,
  timeZone: string,
  days = 1
): { from: string; to: string } {
  return {
    from: from.toDate(timeZone).toISOString(),
    to: from.add({ days }).toDate(timeZone).toISOString(),
  }
}

/**
 * The first day of the week a day is in. Without a locale the week starts on Monday, as
 * the day pickers list it; the program passes the reader's locale, so a Turkish reader
 * sees Monday first and an American one Sunday.
 */
export function weekStart(day: CalendarDate, locale = "tr-TR"): CalendarDate {
  return startOfWeek(day, locale)
}

/** The weekday a locale's week opens with, 0 = Sunday, as the grid's `firstDay` takes it. */
export function firstWeekday(locale: string): number {
  const start = startOfWeek(new CalendarDate(2026, 11, 4), locale)
  return getDayOfWeek(start, "en-US")
}

/**
 * The language with the reader's region: "en" read on an American device is "en-US", on a
 * British one "en-GB". The region decides the first day of the week (ADR-008).
 */
export function regionalLocale(
  language: string,
  preferred: readonly string[] = typeof navigator === "undefined"
    ? []
    : navigator.languages
): string {
  const base = new Intl.Locale(language).language
  return (
    preferred.find((tag) => new Intl.Locale(tag).language === base) ?? language
  )
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

/** The local date and wall-clock time of an instant at the center. */
export function localParts(utc: string, timeZone: string) {
  const zoned = fromDate(new Date(utc), timeZone)
  return {
    date: toCalendarDate(zoned).toString(),
    time: `${pad(zoned.hour)}:${pad(zoned.minute)}`,
  }
}
