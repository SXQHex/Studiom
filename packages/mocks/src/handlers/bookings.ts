import type { Center } from "@workspace/contracts/organization"
import {
  attendanceSet,
  bookingsCancel,
  bookingsCreate,
  seriesJoin,
  seriesPreview,
  type Booking,
  type DanceRole,
  type Session,
} from "@workspace/contracts/schedule"

import {
  bookingEligibility,
  drawCredit,
  isFreeCancellation,
  isActive,
  isFullness,
  missingChoice,
  sessionDay,
  returnCredit,
} from "../rules/booking"
import { isUpcoming, sessionsInScope } from "../rules/schedule"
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

/** The chosen package if it may pay, otherwise the default one. */
function pick(eligible: readonly string[], wanted: string | undefined) {
  if (wanted === undefined) return eligible[0]
  return eligible.includes(wanted) ? wanted : undefined
}

interface BookingRequest {
  session: Session
  center: Center
  personId: string
  role?: DanceRole | undefined
  seat?: string | undefined
  /** The course as a whole (join, preview) rather than this session alone. */
  course?: boolean | undefined
  scope?: "all" | "following" | undefined
  overrideClosed?: boolean | undefined
}

/** The sessions one booking covers: this one, or the rest of its series. */
function targetsOf(
  context: MockContext,
  lookups: Lookups,
  session: Session,
  scope: "all" | "following" = "all"
): Session[] {
  if (session.options.enrollment === "session") return [session]
  const upcoming = sessionsInScope(
    lookups.seriesOf(session),
    session,
    scope,
    context.now()
  )
  // A started or cancelled session still has to answer why it cannot be joined.
  // Closed sessions are not part of the course.
  return isUpcoming(session, context.now())
    ? upcoming.filter((s) => s.sales === "open")
    : [session]
}

/** Collects the facts from the store and asks the booking rule. */
export function eligibilityFor(
  context: MockContext,
  lookups: Lookups,
  {
    session,
    center,
    personId,
    role,
    seat,
    course = false,
    scope = "all",
    overrideClosed = false,
  }: BookingRequest
) {
  const { db } = context
  const { organizationId } = center
  return bookingEligibility({
    targets: (course
      ? targetsOf(context, lookups, session, scope)
      : [session]
    ).map((target) => ({
      session: target,
      bookings: lookups.bookingsOfSession(target.id),
    })),
    timeZone: center.timeZone,
    now: context.now(),
    personId,
    isMember: lookups
      .bindingsOfPerson(personId)
      .some((b) => b.scope === "member" && b.organizationId === organizationId),
    packages: lookups.packagesOf(personId, organizationId),
    hasOpenDebt:
      db.debts.findFirst((q) =>
        q.where({ personId, organizationId, status: "open" })
      ) !== undefined,
    overrideClosed,
    hasWaitlist:
      lookups.planOf(organizationId)?.features.includes("waitlist") ?? false,
    role,
    seat,
  })
}

export function bookingHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids,
  people: SessionPeople
) {
  const { db, auth, now } = context

  /** The session and its center, or the refusal. */
  const forBooking = (sessionId: string) => {
    const session = lookups.sessionById(sessionId)
    if (!session) return problem("not_found")
    const center = lookups.centerOf(session.centerId)
    return center ? { session, center } : problem("internal", "Center missing")
  }

  /** Creates bookings of one package and draws their credits in a single write. */
  const createBookings = async (
    list: readonly Omit<Booking, "id" | "createdAt">[]
  ) => {
    const items = list.map((values): Booking =>
      Object.assign({ id: ids("bkg"), createdAt: now().toISOString() }, values)
    )
    await Promise.all(items.map((item) => db.bookings.create(item)))
    const paying = items.filter((item) => item.status === "booked")
    const packageId = paying[0]?.packageId
    if (packageId) {
      await db.packages.update((q) => q.where({ id: packageId }), {
        data(draft) {
          for (const _ of paying) drawCredit(draft)
        },
      })
    }
    return items
  }

  const saveBooking = async (next: Booking) => {
    await db.bookings.update((q) => q.where({ id: next.id }), {
      data(draft) {
        Object.assign(draft, next)
      },
    })
    return next
  }

  /** Whether the signed in person works for this organization. */
  const isStaff = (organizationId: string) => {
    const actorId = auth.get()
    return (
      actorId !== null &&
      lookups
        .bindingsOfPerson(actorId)
        .some(
          (b) =>
            (b.scope === "organization" || b.scope === "center") &&
            b.organizationId === organizationId
        )
    )
  }

  /** Moves a booking of a cancelled session to its makeup (ADR-004). */
  const moveToMakeup = async (
    session: Session,
    organizationId: string,
    personId: string,
    bookingId: string
  ) => {
    if (!isStaff(organizationId)) return problem("forbidden")
    const moved = db.bookings.findFirst((q) => q.where({ id: bookingId }))
    const from = moved && lookups.sessionById(moved.sessionId)
    if (!moved || !from || moved.personId !== personId) {
      return problem("not_found")
    }
    if (from.status !== "cancelled") return refuse("not_cancellable")
    if (!isUpcoming(session, now())) return refuse("session_started")
    if (
      lookups
        .bookingsOfSession(session.id)
        .some((b) => b.personId === personId && isActive(b))
    ) {
      return refuse("already_booked")
    }
    const [created] = await createBookings([
      {
        sessionId: session.id,
        personId,
        packageId: moved.packageId,
        status: "booked",
        role: session.options.roleCapacity ? moved.role : null,
        seat: session.options.seatSelection ? moved.seat : null,
        isMakeup: true,
        priority: false,
        attendanceTakenBy: null,
      },
    ])
    return created ?? problem("internal")
  }

  return [
    handle(bookingsCreate, (input) =>
      write(async () => {
        const found = forBooking(input.sessionId)
        if (found instanceof Response) return found
        const { session, center } = found
        if (input.makeupOf !== undefined) {
          return moveToMakeup(
            session,
            center.organizationId,
            input.personId,
            input.makeupOf
          )
        }
        const staff = isStaff(center.organizationId)
        // The desk books a waiting person straight in: their waiting place is taken over.
        const waiting = lookups
          .bookingsOfSession(session.id)
          .find(
            (b) => b.personId === input.personId && b.status === "waitlisted"
          )
        if (waiting && !input.waitlist && staff) {
          await saveBooking({ ...waiting, status: "cancelled" })
          await db.waitlistOffers.delete((q) =>
            q.where({ bookingId: waiting.id })
          )
          await db.waitlistOutcomes.create({
            bookingId: waiting.id,
            outcome: "accepted",
            joinedAt: waiting.createdAt,
            resolvedAt: now().toISOString(),
          })
        }
        let eligibility = eligibilityFor(context, lookups, {
          ...input,
          session,
          center,
        })
        // A closed session takes a booking only with a written reason.
        if (
          eligibility.reason === "session_closed" &&
          input.reason !== undefined
        ) {
          eligibility = eligibilityFor(context, lookups, {
            ...input,
            session,
            center,
            overrideClosed: true,
          })
        }
        // A manager books past the capacity with a written reason (ADR-021).
        const overbooked =
          input.overCapacity !== undefined &&
          staff &&
          isFullness(eligibility.reason)
        // A package that ran out of days keeps a waiting place; no offer goes to it.
        const expired =
          input.waitlist && staff
            ? lookups
                .packagesOf(input.personId, center.organizationId)
                .map((p) => p.package)
                .filter(
                  (p) =>
                    p.centerId === session.centerId &&
                    sessionDay(session.startsAt, center.timeZone) >= p.expiresOn
                )
                .toSorted((a, b) => b.expiresOn.localeCompare(a.expiresOn))[0]
            : undefined
        if (input.waitlist && expired && eligibility.packageIds.length === 0) {
          const missing = missingChoice(session, input.role, "R1")
          if (missing) return refuse(missing)
          const [queued] = await createBookings([
            {
              sessionId: session.id,
              personId: input.personId,
              packageId: expired.id,
              status: "waitlisted",
              role: session.options.roleCapacity ? (input.role ?? null) : null,
              seat: null,
              isMakeup: false,
              priority: false,
              attendanceTakenBy: null,
            },
          ])
          return queued ?? problem("internal")
        }
        if (input.waitlist) {
          if (eligibility.allowed) return refuse("not_full")
          if (!eligibility.canWaitlist) {
            const waitable =
              eligibility.reason === "full" ||
              eligibility.reason === "role_full"
            return refuse(
              waitable ? "plan_feature" : (eligibility.reason ?? "not_full")
            )
          }
        } else if (eligibility.reason !== null && !overbooked) {
          return refuse(eligibility.reason)
        }
        const packageId = pick(eligibility.packageIds, input.packageId)
        if (packageId === undefined) return refuse("no_package")
        // A waiting place needs the role too (it decides when to offer), but no seat.
        const missing = missingChoice(
          session,
          input.role,
          input.waitlist ? "R1" : input.seat
        )
        if (missing) return refuse(missing)
        const [created] = await createBookings([
          {
            sessionId: session.id,
            personId: input.personId,
            packageId,
            status: input.waitlist ? "waitlisted" : "booked",
            role: session.options.roleCapacity ? (input.role ?? null) : null,
            seat:
              session.options.seatSelection && !input.waitlist
                ? (input.seat ?? null)
                : null,
            isMakeup: false,
            priority: false,
            attendanceTakenBy: null,
          },
        ])
        if (created && overbooked && input.overCapacity) {
          await db.overbookings.create({
            bookingId: created.id,
            reason: input.overCapacity.reason,
          })
        }
        return created ?? problem("internal")
      })
    ),

    handle(seriesPreview, (input) => {
      const found = forBooking(input.sessionId)
      if (found instanceof Response) return found
      const { session, center } = found
      if (session.options.enrollment !== "series") return refuse("not_a_series")
      const eligibility = eligibilityFor(context, lookups, {
        ...input,
        session,
        center,
        course: true,
      })
      const full = new Set(eligibility.fullSessionIds)
      return {
        eligibility,
        fullSessions: targetsOf(context, lookups, session, input.scope).filter(
          (s) => full.has(s.id)
        ),
      }
    }),

    handle(seriesJoin, (input) =>
      write(async () => {
        const found = forBooking(input.sessionId)
        if (found instanceof Response) return found
        const { session, center } = found
        if (session.options.enrollment !== "series") {
          return refuse("not_a_series")
        }
        const eligibility = eligibilityFor(context, lookups, {
          ...input,
          session,
          center,
          course: true,
        })
        const full = new Set(eligibility.fullSessionIds)
        // Only fullness can be confirmed; every other rule still holds.
        const confirmed = input.confirmFull && isFullness(eligibility.reason)
        if (eligibility.reason !== null && !confirmed) {
          return refuse(eligibility.reason)
        }
        const packageId = pick(eligibility.packageIds, input.packageId)
        if (packageId === undefined) return refuse("no_package")
        const missing = missingChoice(session, input.role, input.seat)
        if (missing) return refuse(missing)
        const items = await createBookings(
          targetsOf(context, lookups, session, input.scope).map((target) => ({
            sessionId: target.id,
            personId: input.personId,
            packageId,
            status: "booked" as const,
            role: target.options.roleCapacity ? (input.role ?? null) : null,
            // A full session has no seat to give.
            seat:
              target.options.seatSelection && !full.has(target.id)
                ? (input.seat ?? null)
                : null,
            isMakeup: false,
            priority: true,
            attendanceTakenBy: null,
          }))
        )
        return { items }
      })
    ),

    handle(bookingsCancel, ({ bookingId, leaveGroup }) =>
      write(async () => {
        const booking = db.bookings.findFirst((q) => q.where({ id: bookingId }))
        if (!booking) return problem("not_found")
        const found = forBooking(booking.sessionId)
        if (found instanceof Response) return found
        const { session } = found
        if (booking.status === "waitlisted") {
          const offered = people.runningOffer(booking.id) !== undefined
          await db.waitlistOffers.delete((q) => q.where({ bookingId }))
          const saved = await saveBooking({ ...booking, status: "cancelled" })
          await db.waitlistOutcomes.create({
            bookingId,
            outcome: "removed",
            joinedAt: booking.createdAt,
            resolvedAt: now().toISOString(),
          })
          // A running offer was the open place: it goes to the next one.
          if (offered) await people.offerNext(session, found.center)
          return saved
        }
        if (booking.status !== "booked") return refuse("not_cancellable")
        if (!isUpcoming(session, now())) return refuse("session_started")
        const pkg = db.packages.findFirst((q) =>
          q.where({ id: booking.packageId ?? "" })
        )
        const template = db.packageTemplates.findFirst((q) =>
          q.where({
            id: pkg?.templateId ?? "",
            version: pkg?.templateVersion ?? 0,
          })
        )
        // Only the center takes a member out of a fixed group, and only from it.
        if (leaveGroup) {
          if (!isStaff(found.center.organizationId)) return problem("forbidden")
          if (!booking.priority) return refuse("not_cancellable")
        }
        const free =
          leaveGroup ||
          isFreeCancellation(
            session.startsAt,
            template?.cancelHours ?? 0,
            now()
          )
        if (free && pkg) {
          await db.packages.update((q) => q.where({ id: pkg.id }), {
            data: returnCredit,
          })
        }
        const saved = await saveBooking({
          ...booking,
          status: free ? "cancelled" : "late_cancelled",
        })
        // A place opened: the first waiting person gets a timed offer.
        await people.offerNext(session, found.center)
        return saved
      })
    ),

    handle(attendanceSet, ({ bookingId, status }) =>
      write(async () => {
        const actorId = auth.get()
        const booking = db.bookings.findFirst((q) => q.where({ id: bookingId }))
        if (!booking) return problem("not_found")
        const session = lookups.sessionById(booking.sessionId)
        const center = session && lookups.centerOf(session.centerId)
        if (!session || !center) return problem("internal", "Session missing")
        if (actorId === null) return problem("forbidden")
        if (session.status === "cancelled") return refuse("session_cancelled")
        if (
          booking.status !== "booked" &&
          booking.status !== "attended" &&
          booking.status !== "no_show"
        ) {
          return refuse("attendance_not_open")
        }
        // Open by hand or from the start; closed marks change only by a correction.
        const attendance = people.attendanceOf(session)
        if (attendance.startedAt === null) return refuse("attendance_not_open")
        if (attendance.closedAt !== null) return refuse("attendance_closed")
        return saveBooking({
          ...booking,
          status,
          // Attendance always records who took it (ADR-003).
          attendanceTakenBy: status === "booked" ? null : actorId,
        })
      })
    ),
  ]
}
