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
