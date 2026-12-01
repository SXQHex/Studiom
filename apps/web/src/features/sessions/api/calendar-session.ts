import type { SessionListItem } from "@workspace/contracts/schedule"

import type { CalendarSession } from "../components/session-calendar"
import type { SessionDraft } from "./calendar-drafts"
import { formatSessionTime } from "./format-session-time"
import type { SessionNames } from "./lookups"
import { sessionPhase } from "./session-phase"

/** "Elif Kara" → "EK", as the target marks a session's teacher. */
export function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part.slice(0, 1))
    .join("")
}

/** "14:30 - 15:30" at the center, as the target writes a session's hours. */
export function hoursOf(
  startsAt: string,
  endsAt: string,
  timeZone: string,
  locale: string
): string {
  const clock = { hour: "2-digit", minute: "2-digit", hour12: false } as const
  return `${formatSessionTime(startsAt, timeZone, locale, clock)} - ${formatSessionTime(endsAt, timeZone, locale, clock)}`
}

/**
 * A listed session as the program grid draws it, at its draft place when it has one. A
 * private lesson carries its member's name after the title ("Özel ders · Selin Aksoy").
 */
export function calendarSessionOf(
  session: SessionListItem,
  {
    names,
    now,
    timeZone,
    locale,
    at = session,
    draft = false,
    clashing = false,
  }: {
    names: SessionNames
    now: Date
    timeZone: string
    locale: string
    at?: SessionDraft
    draft?: boolean
    clashing?: boolean
  }
): CalendarSession {
  const base = names.title(session)
  const title =
    session.attendeeName === null ? base : `${base} · ${session.attendeeName}`
  const room = names.room(session)
  const teacher = names.teacher(session.instructorId)
  const time = hoursOf(at.startsAt, at.endsAt, timeZone, locale)
  const weekday = formatSessionTime(at.startsAt, timeZone, locale, {
    weekday: "short",
  })
  const phase = sessionPhase(session, now)
  return {
    id: session.id,
    title,
    room,
    initials: initialsOf(teacher),
    teacher,
    startsAt: at.startsAt,
    endsAt: at.endsAt,
    booked: session.booked,
    capacity: session.capacity,
    editable: phase === "upcoming",
    past: phase === "ended",
    cancelled: phase === "cancelled",
    private: session.capacity === 1,
    draft,
    clashing,
    time,
    label: [title, `${weekday} ${time}`, room].join(", "),
  }
}
