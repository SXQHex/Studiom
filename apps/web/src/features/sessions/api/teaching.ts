import type { InstructorSchedule } from "@workspace/contracts/schedule"

import { localParts } from "./center-day"
import { minutesOf } from "./program-format"

/** Why an instructor cannot teach at a time (target `sdIssue`). */
export type TeachingIssue =
  | { kind: "leave"; reason: string }
  | { kind: "off" }
  | { kind: "hours"; from: string; to: string }

/** Monday 0 to Sunday 6 of a YYYY-MM-DD day. */
export function weekdayIndex(day: string): number {
  return (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7
}

/** The leave an instructor is on that day, if any. */
export function leaveOn(schedule: InstructorSchedule | undefined, day: string) {
  return schedule?.leaves.find((l) => l.from <= day && day <= l.to)
}

/**
 * Whether the instructor can teach from `startsAt` to `endsAt` (Ö3): not on leave, on a
 * day they teach and inside its hours. Without a schedule nothing is checked.
 */
export function teachingIssue(
  schedule: InstructorSchedule | undefined,
  startsAt: string,
  endsAt: string,
  timeZone: string
): TeachingIssue | null {
  if (!schedule) return null
  const start = localParts(startsAt, timeZone)
  const leave = leaveOn(schedule, start.date)
  if (leave) return { kind: "leave", reason: leave.reason }
  if (schedule.week === null) return null
  const hours = schedule.week[weekdayIndex(start.date)]
  if (!hours) return { kind: "off" }
  const end = localParts(endsAt, timeZone)
  const to = end.date === start.date ? minutesOf(end.time) : 24 * 60
  return minutesOf(start.time) < minutesOf(hours.from) ||
    to > minutesOf(hours.to)
    ? { kind: "hours", from: hours.from, to: hours.to }
    : null
}

/**
 * Whether the instructor gives the class (target `sdTeaches`): a title that is no class
 * type of the center ("Hafta sonu atölyesi") can be given by anyone.
 */
export function teachesClass(
  schedules: readonly InstructorSchedule[],
  personId: string,
  title: string
): boolean {
  const base = title.replace(/ · .*$/, "")
  const type = schedules
    .flatMap((s) => s.classes)
    .find((name) => base.startsWith(name))
  const own = schedules.find((s) => s.personId === personId)
  return type === undefined || !own || own.classes.includes(type)
}
