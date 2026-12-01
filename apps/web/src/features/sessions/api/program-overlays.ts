import type { CalendarDate } from "@internationalized/date"
import type {
  InstructorSchedule,
  SessionListItem,
  StudioEvent,
} from "@workspace/contracts/schedule"

import type {
  CalendarOuting,
  CalendarShade,
} from "../components/session-calendar"
import { placed, type SessionDraft } from "./calendar-drafts"
import { hoursOf } from "./calendar-session"
import { leaveOn, weekdayIndex } from "./teaching"
import { atCenter, minutesOf, programHours } from "./program-format"

/** Events the program shows: published, held or cancelled (target `evItems`). */
const shown = new Set<StudioEvent["status"]>(["published", "done", "cancelled"])

/**
 * The events of the shown days, as the program draws them beside the sessions (Ö1). A room
 * filter keeps the events held in that room; one that overlaps a live session of its room
 * is marked as a clash.
 */
export function outingsOf(
  events: readonly StudioEvent[],
  {
    sessions,
    drafts,
    roomId,
    now,
    timeZone,
    locale,
    roomName,
    outside,
  }: {
    sessions: readonly SessionListItem[]
    drafts: ReadonlyMap<string, SessionDraft>
    roomId: string
    now: Date
    timeZone: string
    locale: string
    roomName: (roomId: string) => string
    outside: string
  }
): CalendarOuting[] {
  return events
    .filter((e) => shown.has(e.status))
    .filter((e) => roomId === "" || e.roomId === roomId)
    .map((e) => {
      const cancelled = e.status === "cancelled"
      const clashing =
        !cancelled &&
        e.roomId !== null &&
        sessions.some((s) => {
          if (s.status === "cancelled" || s.roomId !== e.roomId) return false
          const at = placed(s, drafts)
          return at.startsAt < e.endsAt && e.startsAt < at.endsAt
        })
      return {
        id: e.id,
        title: e.title,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        time: hoursOf(e.startsAt, e.endsAt, timeZone, locale),
        place: e.roomId === null ? outside : roomName(e.roomId),
        past: e.status === "done" || Date.parse(e.endsAt) <= now.getTime(),
        cancelled,
        clashing,
      }
    })
}

/**
 * The hours of the shown days the filtered teacher is away (target `naHtml`): a leave or a
 * day off shades the whole day with its reason, a teaching day the hours around it.
 */
export function shadesOf(
  schedule: InstructorSchedule | undefined,
  days: readonly CalendarDate[],
  timeZone: string,
  labels: { leave: (reason: string) => string; off: string }
): CalendarShade[] {
  if (!schedule) return []
  const at = (day: CalendarDate, minutes: number) =>
    atCenter(day.toString(), minutes, timeZone)
  return days.flatMap((day): CalendarShade[] => {
    const whole = (label: string) => [
      {
        startsAt: at(day, programHours.from),
        endsAt: at(day, programHours.to),
        label,
      },
    ]
    const leave = leaveOn(schedule, day.toString())
    if (leave) return whole(labels.leave(leave.reason))
    if (schedule.week === null) return []
    const hours = schedule.week[weekdayIndex(day.toString())]
    if (!hours) return whole(labels.off)
    const from = minutesOf(hours.from)
    const to = minutesOf(hours.to)
    return [
      ...(from > programHours.from
        ? [
            {
              startsAt: at(day, programHours.from),
              endsAt: at(day, from),
              label: null,
            },
          ]
        : []),
      ...(to < programHours.to
        ? [
            {
              startsAt: at(day, to),
              endsAt: at(day, programHours.to),
              label: null,
            },
          ]
        : []),
    ]
  })
}
