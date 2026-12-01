import { parseDateTime, toZoned } from "@internationalized/date"

import { formatSessionTime } from "./format-session-time"

const clock = { hour: "2-digit", minute: "2-digit", hour12: false } as const

/** "14:30" at the center. */
export function clockOf(utc: string, timeZone: string, locale: string) {
  return formatSessionTime(utc, timeZone, locale, clock)
}

/** "Pzt" at the center. */
export function weekdayOf(utc: string, timeZone: string, locale: string) {
  return formatSessionTime(utc, timeZone, locale, { weekday: "short" })
}

/** "Pzt 2 Kas", as the target names a session's day (`lab`). */
export function dayLabel(utc: string, timeZone: string, locale: string) {
  const day = formatSessionTime(utc, timeZone, locale, { day: "numeric" })
  const month = formatSessionTime(utc, timeZone, locale, { month: "short" })
  return `${weekdayOf(utc, timeZone, locale)} ${day} ${month}`
}

/** "Pzt 14:30", a session's weekday and start. */
export function weekdayClock(utc: string, timeZone: string, locale: string) {
  return `${weekdayOf(utc, timeZone, locale)} ${clockOf(utc, timeZone, locale)}`
}

/** Minutes between two instants. */
export function minutesBetween(startsAt: string, endsAt: string) {
  return Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000)
}

/** "19:00" as minutes after midnight; NaN for anything else. */
export function minutesOf(time: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(time)
  return match ? Number(match[1]) * 60 + Number(match[2]) : Number.NaN
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

/** Minutes after midnight as "19:00". */
export function timeOf(minutes: number) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

/** The program's hours, 08:00 to 22:00 (target `H0`, `H1`). */
export const programHours = { from: 8 * 60, to: 22 * 60 } as const

/** The UTC instant of a wall-clock time on a day at the center (ADR-008). */
export function atCenter(date: string, minutes: number, timeZone: string) {
  return toZoned(parseDateTime(`${date}T${timeOf(minutes)}`), timeZone)
    .toDate()
    .toISOString()
}

/** "3 Kas" at the center. */
export function formatShort(utc: string, timeZone: string, locale: string) {
  const day = formatSessionTime(utc, timeZone, locale, { day: "numeric" })
  const month = formatSessionTime(utc, timeZone, locale, { month: "short" })
  return `${day} ${month}`
}
