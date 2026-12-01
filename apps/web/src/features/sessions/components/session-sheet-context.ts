import type { Room } from "@workspace/contracts/organization"
import type { Person } from "@workspace/contracts/person"
import type {
  InstructorSchedule,
  RosterEntry,
  Session,
  SessionListItem,
} from "@workspace/contracts/schedule"

import type { SessionNames } from "../api/lookups"

/** What every step of the session sheet works with. */
export interface SessionSheetContext {
  session: SessionListItem
  /** The session's name on the program ("Özel ders · Selin Aksoy"). */
  title: string
  /** The sessions of its series, oldest first; only itself for a single session. */
  series: readonly Session[]
  /** The center's sessions around it, to find clashes before saving. */
  nearby: readonly Session[]
  /** Its active bookings. */
  roster: readonly RosterEntry[]
  names: SessionNames
  rooms: readonly Room[]
  teachers: readonly Person[]
  /** When and what each teacher gives (Ö3). */
  schedules: readonly InstructorSchedule[]
  center: { id: string; organizationId: string; timeZone: string }
  locale: string
  now: Date
  /** Closes the sheet and shows what happened. */
  done: (notice: string) => void
  /** Goes back to the summary. */
  back: () => void
}

/** The upcoming sessions a "this and following" change reaches, this one first. */
export function followingOf({ session, series, now }: SessionSheetContext) {
  if (session.seriesId === null) return [session]
  return series.filter(
    (s) =>
      s.startsAt >= session.startsAt &&
      s.status === "scheduled" &&
      Date.parse(s.startsAt) > now.getTime()
  )
}

/** The first scheduled session that overlaps a place and time in the same room. */
export function roomClash(
  nearby: readonly Session[],
  at: { startsAt: string; endsAt: string; roomId: string },
  skip: ReadonlySet<string>
) {
  return nearby.find(
    (o) =>
      !skip.has(o.id) &&
      o.status === "scheduled" &&
      o.roomId === at.roomId &&
      o.startsAt < at.endsAt &&
      at.startsAt < o.endsAt
  )
}

/** The members of a session's fixed group: its course enrollments (ADR-021). */
export function fixedGroupOf({ roster }: SessionSheetContext) {
  return roster.filter(
    (r) => r.booking.priority && r.booking.status === "booked"
  )
}
