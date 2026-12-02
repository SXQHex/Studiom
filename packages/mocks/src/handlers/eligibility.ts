import type { Center } from "@workspace/contracts/organization"
import type { DanceRole, Session } from "@workspace/contracts/schedule"

import { bookingEligibility } from "../rules/booking"
import { isUpcoming, sessionsInScope } from "../rules/schedule"
import type { Lookups } from "./lookups"
import type { MockContext } from "./respond"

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
  /** A waiting place the desk is about to take over; it does not count as a booking. */
  replacing?: string | undefined
}

/** The sessions one booking covers: this one, or the rest of its series. */
export function targetsOf(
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
    replacing,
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
      bookings: lookups
        .bookingsOfSession(target.id)
        .filter((b) => b.id !== replacing),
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
