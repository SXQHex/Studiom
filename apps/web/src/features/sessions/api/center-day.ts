import {
  fromDate,
  startOfWeek,
  toCalendarDate,
  type CalendarDate,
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

/** The Monday of the week a day is in; weeks start on Monday in both languages. */
export function weekStart(day: CalendarDate): CalendarDate {
  return startOfWeek(day, "tr-TR")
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
