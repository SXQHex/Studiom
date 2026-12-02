import type { SoldPackage } from "@workspace/contracts/commerce"
import type { Money } from "@workspace/contracts/primitives"
import type { Center } from "@workspace/contracts/organization"
import {
  attendanceClose,
  attendanceCorrect,
  attendanceStart,
  sessionCandidates,
  type Booking,
  type SessionAttendance,
  type CandidateBlock,
  type DanceRole,
  type RosterEntry,
  type Session,
  type SessionCandidate,
  type WaitlistHold,
  type WaitlistLine,
} from "@workspace/contracts/schedule"
import { parseDate } from "@internationalized/date"

import { countPlaces, isActive, isFullness, sessionDay } from "../rules/booking"
import { addMinutes } from "../seed/clock"
import { eligibilityFor } from "./eligibility"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** Credits left on a package; null when unlimited or without one. */
const creditsOf = (pkg: SoldPackage | undefined) =>
  !pkg || pkg.creditsTotal === null
    ? null
    : Math.max(0, pkg.creditsTotal - pkg.creditsUsed)

/** The package that ran out of days before the session, as its last day. */
const expiryOf = (
  pkg: SoldPackage | undefined,
  session: Session,
  center: Center
): WaitlistHold | null => {
  if (!pkg) return null
  if (sessionDay(session.startsAt, center.timeZone) < pkg.expiresOn) return null
  return {
    reason: "package_expired",
    on: parseDate(pkg.expiresOn).subtract({ days: 1 }).toString(),
  }
}

/**
 * The people of one session as the center desk sees them (target `seans`): participants,
 * the waiting list with its outcomes, and the members it can book or queue.
 */
export function createSessionPeople(context: MockContext, lookups: Lookups) {
  const { db, now } = context

  const nameOf = (personId: string) => {
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    return person ? `${person.firstName} ${person.lastName}` : ""
  }

  const templateOf = (pkg: SoldPackage | undefined) =>
    pkg
      ? db.packageTemplates
          .findMany((q) => q.where({ id: pkg.templateId }))
          .find((t) => t.version === pkg.templateVersion)
      : undefined

  const packageById = (packageId: string | null) =>
    packageId === null
      ? undefined
      : db.packages.findFirst((q) => q.where({ id: packageId }))

  const rosterEntry = (booking: Booking): RosterEntry => {
    const pkg = packageById(booking.packageId)
    return {
      booking,
      name: nameOf(booking.personId),
      packageName: templateOf(pkg)?.name ?? null,
      attendanceTakenByName:
        booking.attendanceTakenBy === null
          ? null
          : nameOf(booking.attendanceTakenBy) || null,
      creditsLeft: creditsOf(pkg),
      overCapacity:
        db.overbookings.findFirst((q) => q.where({ bookingId: booking.id })) !==
        undefined,
    }
  }

  /** The person's open debt in the organization; a warning only (ADR-021). */
  const debtOf = (personId: string, organizationId: string): Money | null => {
    const open = db.debts.findMany((q) =>
      q.where({ personId, organizationId, status: "open" })
    )
    const first = open[0]
    if (!first) return null
    return {
      amountMinor: open.reduce((sum, d) => sum + d.amount.amountMinor, 0),
      currency: first.amount.currency,
    }
  }

  /** The person's latest package in the organization. */
  const latestPackage = (personId: string, organizationId: string) =>
    lookups
      .packagesOf(personId, organizationId)
      .map((p) => p.package)
      .toSorted((a, b) => b.expiresOn.localeCompare(a.expiresOn))[0]

  /** How long an offered place is held: the organization's booking policy. */
  const offerMinutesOf = (organizationId: string) =>
    db.policies.findFirst((q) => q.where({ organizationId }))?.versions[0]
      ?.policy.offerMinutes ?? 30

  const runningOffer = (bookingId: string) => {
    const offer = db.waitlistOffers.findFirst((q) => q.where({ bookingId }))
    return offer && Date.parse(offer.expiresAt) > now().getTime()
      ? offer
      : undefined
  }

  const waitlistOf = (session: Session, center: Center) => {
    const plan = lookups.planOf(center.organizationId)
    if (!plan?.features.includes("waitlist")) return null
    const bookings = lookups.bookingsOfSession(session.id)
    const line = (
      booking: Booking,
      values: Pick<WaitlistLine, "status" | "offer" | "resolvedAt"> & {
        joinedAt: string
      }
    ): WaitlistLine => {
      const pkg = packageById(booking.packageId)
      return {
        bookingId: booking.id,
        personId: booking.personId,
        name: nameOf(booking.personId),
        role: booking.role,
        packageName: templateOf(pkg)?.name ?? null,
        creditsLeft: creditsOf(pkg),
        hold: expiryOf(pkg, session, center),
        debt: debtOf(booking.personId, center.organizationId),
        ...values,
      }
    }
    const queue = bookings
      .filter((b) => b.status === "waitlisted")
      .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((b) => {
        const offer = runningOffer(b.id)
        return line(b, {
          status: offer ? "offered" : "waiting",
          offer: offer
            ? { offeredAt: offer.offeredAt, expiresAt: offer.expiresAt }
            : null,
          resolvedAt: null,
          joinedAt: b.createdAt,
        })
      })
    const ids = new Set(bookings.map((b) => b.id))
    const outcomes = db.waitlistOutcomes
      .findMany()
      .filter((o) => ids.has(o.bookingId))
      .toSorted((a, b) => b.resolvedAt.localeCompare(a.resolvedAt))
      .flatMap((o) => {
        const booking = bookings.find((b) => b.id === o.bookingId)
        return booking
          ? [
              line(booking, {
                status: o.outcome,
                offer: null,
                resolvedAt: o.resolvedAt,
                joinedAt: o.joinedAt,
              }),
            ]
          : []
      })
    return {
      offerMinutes: offerMinutesOf(center.organizationId),
      lines: [...queue, ...outcomes],
    }
  }

  /** The category a person books with: the one the seed names, else their last booking's. */
  const roleOf = (personId: string): DanceRole | null =>
    db.personRoles.findFirst((q) => q.where({ personId }))?.role ??
    db.bookings
      .findMany((q) => q.where({ personId }))
      .filter((b) => b.role !== null)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.role ??
    null

  const candidatesOf = (
    session: Session,
    center: Center,
    purpose: "book" | "waitlist"
  ): SessionCandidate[] => {
    const bookings = lookups.bookingsOfSession(session.id)
    const placed = new Set(
      bookings
        .filter(
          (b) =>
            isActive(b) && (purpose === "waitlist" || b.status !== "waitlisted")
        )
        .map((b) => b.personId)
    )
    // Who cancelled this session comes first: the desk often books them back.
    const cancelledHere = new Set(
      bookings
        .filter(
          (b) =>
            (b.status === "cancelled" || b.status === "late_cancelled") &&
            db.waitlistOutcomes.findFirst((q) =>
              q.where({ bookingId: b.id })
            ) === undefined
        )
        .map((b) => b.personId)
    )
    const members = db.bindings
      .findMany((q) =>
        q.where({ scope: "member", status: "active", homeCenterId: center.id })
      )
      .map((b) => b.personId)
      .filter((id) => !placed.has(id))
      .toSorted(
        (a, b) => Number(cancelledHere.has(b)) - Number(cancelledHere.has(a))
      )
    const counts = countPlaces(bookings)
    const quota = session.options.roleCapacity
    return members.map((personId) => {
      const role = quota ? roleOf(personId) : null
      const eligibility = eligibilityFor(context, lookups, {
        session,
        center,
        personId,
        ...(role ? { role } : {}),
      })
      // A waiting person is "already booked": their queued package pays for the place.
      const queued = bookings.find(
        (b) => b.personId === personId && b.status === "waitlisted"
      )
      const paying =
        eligibility.packageIds[0] ??
        (eligibility.reason === "already_booked"
          ? (queued?.packageId ?? undefined)
          : undefined)
      const pkg = paying
        ? packageById(paying)
        : latestPackage(personId, center.organizationId)
      const expiry = expiryOf(pkg, session, center)
      // Waiting on the list is the person's own place: booking them takes it over.
      const usable =
        paying !== undefined &&
        (eligibility.reason === null ||
          isFullness(eligibility.reason) ||
          eligibility.reason === "already_booked")
      let block: CandidateBlock | null = null
      // A package used up leaves the member passive; one that ran out of days says when.
      const usedUp = creditsOf(pkg) === 0
      if (!usable && purpose === "book")
        block =
          expiry && !usedUp
            ? { reason: "package_expired", on: expiry.on }
            : { reason: "inactive_member" }
      if (purpose === "waitlist") {
        if (!usable && (!expiry || usedUp))
          block = { reason: "inactive_member" }
        else if (role && quota) {
          const taken = role === "leader" ? counts.leaders : counts.followers
          const places = quota[role] - taken
          if (places > 0 && counts.booked < session.capacity)
            block = { reason: "role_has_room", role, places }
        }
      }
      return {
        personId,
        name: nameOf(personId),
        role,
        packageName: templateOf(pkg)?.name ?? null,
        creditsLeft: creditsOf(pkg),
        packageExpired: expiry !== null,
        block,
        debt: debtOf(personId, center.organizationId),
        hold: purpose === "waitlist" && !usedUp ? expiry : null,
      }
    })
  }

  /**
   * A place opened: the first waiting person without a hold gets an offer, held for the
   * policy's minutes or until the session starts.
   */
  const offerNext = async (session: Session, center: Center) => {
    const list = waitlistOf(session, center)
    if (!list) return
    if (list.lines.some((l) => l.status === "offered")) return
    const next = list.lines.find((l) => l.status === "waiting" && !l.hold)
    if (!next) return
    const until = addMinutes(now().toISOString(), list.offerMinutes)
    const expiresAt = until < session.startsAt ? until : session.startsAt
    if (expiresAt <= now().toISOString()) return
    db.waitlistOffers.delete((q) => q.where({ bookingId: next.bookingId }))
    await db.waitlistOffers.create({
      bookingId: next.bookingId,
      offeredAt: now().toISOString(),
      expiresAt,
    })
  }

  /**
   * An offer that ran out unanswered ends the person's turn: the outcome is "expired" and
   * the place goes to the next one, as the target's countdown does (`wlTick`).
   */
  const settleOffers = async (session: Session, center: Center) => {
    const nowIso = now().toISOString()
    const lapsed = lookups
      .bookingsOfSession(session.id)
      .filter((b) => b.status === "waitlisted")
      .flatMap((b) => {
        const offer = db.waitlistOffers.findFirst((q) =>
          q.where({ bookingId: b.id })
        )
        return offer && offer.expiresAt <= nowIso ? [{ booking: b, offer }] : []
      })
    if (lapsed.length === 0) return
    await Promise.all(
      lapsed.map(async ({ booking, offer }) => {
        db.waitlistOffers.delete((q) => q.where({ bookingId: booking.id }))
        await db.bookings.update((q) => q.where({ id: booking.id }), {
          data(draft) {
            draft.status = "cancelled"
          },
        })
        await db.waitlistOutcomes.create({
          bookingId: booking.id,
          outcome: "expired",
          joinedAt: booking.createdAt,
          resolvedAt: offer.expiresAt,
        })
      })
    )
    await offerNext(session, center)
  }

  /** The session's attendance: opened by hand, or by itself when the session starts. */
  const attendanceOf = (session: Session): SessionAttendance => {
    const record = db.attendances.findFirst((q) =>
      q.where({ sessionId: session.id })
    )
    if (record) {
      const { sessionId: _, ...attendance } = record
      return attendance
    }
    const started =
      session.status === "scheduled" &&
      Date.parse(session.startsAt) <= now().getTime()
    return {
      startedAt: started ? session.startsAt : null,
      startedBy: null,
      closedAt: null,
      closedBy: null,
      correction: null,
    }
  }

  const saveAttendance = async (
    session: Session,
    attendance: SessionAttendance
  ) => {
    db.attendances.delete((q) => q.where({ sessionId: session.id }))
    await db.attendances.create({ sessionId: session.id, ...attendance })
    return attendance
  }

  return {
    rosterEntry,
    waitlistOf,
    candidatesOf,
    offerNext,
    settleOffers,
    runningOffer,
    attendanceOf,
    saveAttendance,
  }
}
export type SessionPeople = ReturnType<typeof createSessionPeople>

export function sessionDeskHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  people: SessionPeople
) {
  const { db, auth, now } = context

  /** The session, its center and who acts: the center's staff or its teacher. */
  const actorOn = (sessionId: string) => {
    const session = lookups.sessionById(sessionId)
    if (!session) return problem("not_found")
    const center = lookups.centerOf(session.centerId)
    if (!center) return problem("internal", "Center missing")
    const actorId = auth.get()
    if (actorId === null) return problem("forbidden")
    const bindings = lookups.bindingsOfPerson(actorId)
    const desk = bindings.some(
      (b) =>
        (b.scope === "organization" &&
          b.organizationId === center.organizationId) ||
        (b.scope === "center" && b.centerId === center.id)
    )
    const teaches =
      session.instructorId === actorId || session.assistantIds.includes(actorId)
    if (!desk && !teaches) return problem("forbidden")
    // The organization's managers and the center manager; staff mark but do not correct.
    const manager = bindings.some(
      (b) =>
        (b.scope === "organization" &&
          b.organizationId === center.organizationId) ||
        (b.scope === "center" &&
          b.centerId === center.id &&
          b.role === "center_manager")
    )
    return {
      session,
      center,
      manager,
      by: desk ? ("center" as const) : ("teacher" as const),
    }
  }

  return [
    handle(attendanceStart, ({ sessionId }) =>
      write(async () => {
        const found = actorOn(sessionId)
        if (found instanceof Response) return found
        const { session, by } = found
        if (session.status === "cancelled") return refuse("session_cancelled")
        const attendance = people.attendanceOf(session)
        if (attendance.startedAt !== null) return attendance
        return people.saveAttendance(session, {
          ...attendance,
          startedAt: now().toISOString(),
          startedBy: by,
        })
      })
    ),

    handle(attendanceClose, ({ sessionId }) =>
      write(async () => {
        const found = actorOn(sessionId)
        if (found instanceof Response) return found
        const { session, by } = found
        const attendance = people.attendanceOf(session)
        if (attendance.startedAt === null) return refuse("attendance_not_open")
        if (attendance.closedAt !== null) return refuse("attendance_closed")
        const unmarked = lookups
          .bookingsOfSession(session.id)
          .some((b) => b.status === "booked")
        if (unmarked) return refuse("attendance_incomplete")
        return people.saveAttendance(session, {
          ...attendance,
          closedAt: now().toISOString(),
          closedBy: by,
        })
      })
    ),

    handle(attendanceCorrect, ({ sessionId, marks, reason }) =>
      write(async () => {
        const found = actorOn(sessionId)
        if (found instanceof Response) return found
        const { session, manager } = found
        // After the close only a manager corrects, with a reason (ADR-021).
        if (!manager) return problem("forbidden")
        const attendance = people.attendanceOf(session)
        if (attendance.closedAt === null) return refuse("attendance_not_closed")
        const actorId = auth.get()
        for (const mark of marks) {
          const booking = db.bookings.findFirst((q) =>
            q.where({ id: mark.bookingId, sessionId })
          )
          if (!booking) return problem("not_found")
          if (booking.status !== "attended" && booking.status !== "no_show")
            return refuse("attendance_not_open")
        }
        await Promise.all(
          marks.map((mark) =>
            db.bookings.update((q) => q.where({ id: mark.bookingId }), {
              data(draft) {
                draft.status = mark.status
                draft.attendanceTakenBy = actorId
              },
            })
          )
        )
        return people.saveAttendance(session, {
          ...attendance,
          correction: { at: now().toISOString(), reason },
        })
      })
    ),

    handle(sessionCandidates, ({ sessionId, purpose }) => {
      const session = lookups.sessionById(sessionId)
      if (!session) return problem("not_found")
      const center = lookups.centerOf(session.centerId)
      if (!center) return problem("internal", "Center missing")
      const items = people.candidatesOf(session, center, purpose)
      return { items, total: items.length }
    }),
  ]
}
