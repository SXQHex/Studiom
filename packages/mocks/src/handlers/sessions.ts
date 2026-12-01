import type { Center } from "@workspace/contracts/organization"
import {
  sessionsCancel,
  sessionsCreate,
  sessionsGet,
  sessionsUpdate,
  type Session,
  type SessionChanges,
} from "@workspace/contracts/schedule"

import {
  capacityWarningOf,
  countPlaces,
  isActive,
  returnCredit,
} from "../rules/booking"
import { localTimeToUtc, addMinutes } from "../seed/clock"
import { parseDate } from "@internationalized/date"
import {
  applyChanges,
  clashProblem,
  roleProblem,
  roomProblem,
  localDay,
  scopeProblem,
  seriesHorizonWeeks,
  teachingProblem,
  sessionsInScope,
} from "../rules/schedule"
import { eligibilityFor } from "./eligibility"
import type { Lookups } from "./lookups"
import type { SessionPeople } from "./session-desk"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

export function sessionHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids,
  people: SessionPeople
) {
  const { db, auth, now } = context

  const { rosterEntry } = people

  /** The session and its center, or the refusal. */
  const found = (sessionId: string) => {
    const session = lookups.sessionById(sessionId)
    if (!session) return problem("not_found")
    const center = lookups.centerOf(session.centerId)
    return center ? { session, center } : problem("internal", "Center missing")
  }

  const saveSessions = (list: readonly Session[]) =>
    Promise.all(
      list.map((next) =>
        db.sessions.update((q) => q.where({ id: next.id }), {
          data(draft) {
            Object.assign(draft, next)
          },
        })
      )
    )

  /** Cancels the bookings of cancelled sessions and returns their credits. */
  const releaseBookings = async (sessions: readonly Session[]) => {
    const active = sessions
      .flatMap((s) => lookups.bookingsOfSession(s.id))
      .filter(isActive)
    // One write per package: several cancelled sessions may share one.
    const returned = new Map<string, number>()
    for (const { status, packageId } of active) {
      if (status !== "waitlisted" && packageId !== null) {
        returned.set(packageId, (returned.get(packageId) ?? 0) + 1)
      }
    }
    await Promise.all(
      [...returned].map(([packageId, count]) =>
        db.packages.update((q) => q.where({ id: packageId }), {
          data(draft) {
            for (let i = 0; i < count; i++) returnCredit(draft)
          },
        })
      )
    )
    await Promise.all(
      active.map((booking) =>
        db.bookings.update((q) => q.where({ id: booking.id }), {
          data(draft) {
            draft.status = "cancelled"
          },
        })
      )
    )
  }

  /** Whether the person has an active teaching binding at the center. */
  const teachesAt = (
    personId: string,
    centerId: string,
    roles: readonly ("instructor" | "assistant")[]
  ) =>
    lookups
      .bindingsOfPerson(personId)
      .some(
        (b) =>
          b.scope === "instructor" &&
          b.centerId === centerId &&
          roles.includes(b.role)
      )

  const teacherProblem = (session: Session, centerId: string) => {
    if (!teachesAt(session.instructorId, centerId, ["instructor"])) {
      return "invalid_instructor"
    }
    const assistantsFit = session.assistantIds.every((id) =>
      teachesAt(id, centerId, ["instructor", "assistant"])
    )
    return assistantsFit ? null : "invalid_assistant"
  }

  /** Why the new versions cannot be saved, if one of them cannot. */
  const changeProblem = (
    targets: readonly Session[],
    next: readonly Session[],
    center: Center,
    changes: SessionChanges
  ) => {
    const peopleChanged =
      changes.instructorId !== undefined || changes.assistantIds !== undefined
    const moved =
      changes.date !== undefined ||
      changes.startTime !== undefined ||
      changes.durationMinutes !== undefined ||
      changes.roomId !== undefined
    const schedules = db.instructorSchedules.findMany((q) =>
      q.where({ centerId: center.id })
    )
    const titleOf = (s: Session) =>
      s.title ??
      db.disciplines.findFirst((q) => q.where({ id: s.disciplineId }))?.name ??
      ""
    const changing = new Set(next.map((s) => s.id))
    const others = db.sessions.all().filter((s) => !changing.has(s.id))
    const previous = new Map(targets.map((s) => [s.id, s]))
    for (const session of next) {
      const before = previous.get(session.id) ?? session
      if (Date.parse(session.startsAt) <= +now()) return "in_past"
      const room = db.rooms.findFirst((q) => q.where({ id: session.roomId }))
      const counts = countPlaces(lookups.bookingsOfSession(session.id))
      const issue =
        roomProblem(before, session, room, counts.booked) ??
        roleProblem(before, session, counts) ??
        (peopleChanged ? teacherProblem(session, center.id) : null) ??
        (changes.instructorId === undefined
          ? null
          : teachingProblem(
              session,
              titleOf(session),
              schedules,
              center.timeZone
            )) ??
        (moved || peopleChanged
          ? clashProblem(session, [
              ...others,
              ...next.filter((s) => s.id !== session.id),
            ])
          : null)
      if (issue) return issue
    }
    return null
  }

  return [
    handle(sessionsGet, ({ sessionId }) =>
      write(async () => {
        const session = lookups.sessionById(sessionId)
        if (!session) return problem("not_found")
        const center = lookups.centerOf(session.centerId)
        if (!center) return problem("internal", "Center missing")
        // Offers that ran out while no one looked are settled before the session is read.
        await people.settleOffers(session, center)
        const actorId = auth.get()
        const bookings = lookups.bookingsOfSession(sessionId)
        const isMember =
          actorId !== null &&
          lookups
            .bindingsOfPerson(actorId)
            .some(
              (b) =>
                b.scope === "member" &&
                b.organizationId === center.organizationId
            )
        return {
          session,
          counts: countPlaces(bookings),
          capacityWarning: capacityWarningOf(session, bookings),
          roster: bookings.filter(isActive).map((b) => rosterEntry(b)),
          cancelled: bookings
            .filter(
              (b) => b.status === "cancelled" || b.status === "late_cancelled"
            )
            // Cancelled waiting places are the waiting list's outcomes, not participants.
            .filter(
              (b) =>
                db.waitlistOutcomes.findFirst((q) =>
                  q.where({ bookingId: b.id })
                ) === undefined
            )
            // Someone booked again shows once, with the booking they hold now.
            .filter(
              (b) =>
                !bookings.some(
                  (other) => other.personId === b.personId && isActive(other)
                )
            )
            .map((b) => rosterEntry(b)),
          attendance: people.attendanceOf(session),
          waitlist: people.waitlistOf(session, center),
          viewer:
            actorId !== null && isMember
              ? {
                  booking:
                    bookings.find(
                      (b) => b.personId === actorId && isActive(b)
                    ) ?? null,
                  eligibility: eligibilityFor(context, lookups, {
                    session,
                    center,
                    personId: actorId,
                  }),
                }
              : null,
        }
      })
    ),

    handle(sessionsUpdate, ({ sessionId, scope, changes }) =>
      write(async () => {
        const loaded = found(sessionId)
        if (loaded instanceof Response) return loaded
        const { session, center } = loaded
        const blocked = scopeProblem(session, scope, now())
        if (blocked) return refuse(blocked)
        const series = lookups.seriesOf(session)
        const targets = sessionsInScope(series, session, scope, now())
        // "This and following" splits the series, so the earlier part keeps its values.
        const split =
          scope === "following" &&
          series.some((s) => s.startsAt < session.startsAt)
        const seriesId = split ? ids("ser") : session.seriesId
        const next = targets.map((target) =>
          Object.assign(
            applyChanges(target, session, changes, center.timeZone),
            { seriesId }
          )
        )
        // The earlier part of a split series now ends with its last session.
        const earlier = split
          ? series
              .filter((s) => s.startsAt < session.startsAt)
              .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))
          : []
        const lastEarlier = earlier.at(-1)
        const kept = earlier.map((s): Session =>
          Object.assign({}, s, {
            seriesEndsOn: localDay(
              lastEarlier?.startsAt ?? s.startsAt,
              center.timeZone
            ),
          })
        )
        // Role places cannot be added to a session without role balance.
        if (
          changes.roleCapacity !== undefined &&
          changes.roleCapacity !== null &&
          targets.some((t) => t.options.roleCapacity === null)
        ) {
          return refuse("invalid_role_capacity")
        }
        const refusal = changeProblem(targets, next, center, changes)
        if (refusal) return refuse(refusal)
        await saveSessions([...kept, ...next])
        return { items: [...kept, ...next] }
      })
    ),

    handle(sessionsCreate, (draft) =>
      write(async () => {
        const center = lookups.centerOf(draft.centerId)
        if (!center) return problem("not_found")
        const discipline = db.disciplines.findFirst((q) =>
          q.where({ id: draft.disciplineId })
        )
        if (
          !discipline ||
          discipline.organizationId !== center.organizationId
        ) {
          return problem("invalid", "Unknown discipline")
        }
        // A series with no end is made a rolling window ahead (ADR-004).
        const weeks = draft.weeks ?? seriesHorizonWeeks
        const seriesId = weeks > 1 ? ids("ser") : null
        const first = parseDate(draft.date)
        const seriesEndsOn =
          seriesId === null || draft.weeks === null
            ? null
            : first.add({ weeks: weeks - 1 }).toString()
        const created: Session[] = Array.from({ length: weeks }, (_, week) => {
          const startsAt = localTimeToUtc(
            first.add({ weeks: week }),
            draft.startTime,
            center.timeZone
          )
          return {
            id: ids("ses"),
            centerId: center.id,
            roomId: draft.roomId,
            disciplineId: draft.disciplineId,
            title: draft.title,
            instructorId: draft.instructorId,
            assistantIds: draft.assistantIds,
            startsAt,
            endsAt: addMinutes(startsAt, draft.durationMinutes),
            capacity: draft.capacity,
            level: draft.level,
            options: draft.options,
            seriesId,
            seriesEndsOn,
            sales: "open",
            status: "scheduled",
            cancelReason: null,
          }
        })
        if (created.some((s) => Date.parse(s.startsAt) <= now().getTime())) {
          return refuse("in_past")
        }
        const quota = draft.options.roleCapacity
        if (
          quota !== null &&
          (quota.leader > draft.capacity || quota.follower > draft.capacity)
        ) {
          return refuse("invalid_role_capacity")
        }
        const room = db.rooms.findFirst((q) => q.where({ id: draft.roomId }))
        for (const next of created) {
          const issue =
            roomProblem(next, next, room, 0) ??
            teacherProblem(next, center.id) ??
            clashProblem(next, db.sessions.findMany())
          if (issue) return refuse(issue)
        }
        await Promise.all(created.map((s) => db.sessions.create(s)))
        return { items: created }
      })
    ),

    handle(sessionsCancel, ({ sessionId, scope, reason }) =>
      write(async () => {
        const loaded = found(sessionId)
        if (loaded instanceof Response) return loaded
        const { session } = loaded
        const blocked = scopeProblem(session, scope, now())
        if (blocked) return refuse(blocked)
        const next = sessionsInScope(
          lookups.seriesOf(session),
          session,
          scope,
          now()
        ).map((target): Session =>
          Object.assign({}, target, {
            status: "cancelled" as const,
            cancelReason: reason,
          })
        )
        await saveSessions(next)
        await releaseBookings(next)
        return { items: next }
      })
    ),
  ]
}
