import { fromDate, toCalendarDate } from "@internationalized/date"
import {
  privateRequestRespond,
  privateRequestsList,
  type PrivateRequest,
  type PrivateRequestCheck,
  type PrivateRequestItem,
} from "@workspace/contracts/desk"
import type { Center } from "@workspace/contracts/organization"
import type { Money } from "@workspace/contracts/primitives"
import type { Session } from "@workspace/contracts/schedule"

import { drawCredit } from "../rules/booking"
import { teachingProblem } from "../rules/schedule"
import { addMinutes } from "../seed/clock"
import type { ListHandler } from "./desk"
import { eligibilityFor } from "./eligibility"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** How long a member has to answer a proposed time. */
const answerHours = 48

/** The lesson the request asks for, as the session accepting it would make. */
function lessonOf(request: PrivateRequest, roomId: string): Session {
  return {
    id: `lesson_${request.id}`,
    centerId: request.centerId,
    roomId,
    disciplineId: request.disciplineId,
    title: "Özel ders",
    instructorId: request.instructorId,
    assistantIds: [],
    startsAt: request.startsAt,
    endsAt: addMinutes(request.startsAt, request.durationMinutes),
    capacity: 1,
    level: "all",
    options: {
      enrollment: "session",
      roleCapacity: null,
      seatSelection: false,
      levelPrerequisite: null,
    },
    seriesId: null,
    seriesEndsOn: null,
    sales: "open",
    status: "scheduled",
    cancelReason: null,
  }
}

/**
 * Özel ders talepleri (target `talepler`): the desk reads each request with what would
 * stop the lesson, and accepts it (the session is made and the member booked), proposes
 * another time or declines it with a reason.
 */
export function privateRequestHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids,
  list: ListHandler
) {
  const { db, now } = context

  const overlapping = (request: PrivateRequest) => {
    const endsAt = addMinutes(request.startsAt, request.durationMinutes)
    return db.sessions.findMany((q) =>
      q.where(
        (s) =>
          s.status === "scheduled" &&
          // An accepted request's own lesson does not clash with it.
          s.id !== request.sessionId &&
          s.startsAt < endsAt &&
          request.startsAt < s.endsAt
      )
    )
  }

  /** The room the accepted lesson holds, else the smallest room free for it. */
  const freeRoomOf = (request: PrivateRequest) => {
    const heldId = request.roomId
    if (heldId !== null) {
      const held = db.rooms.findFirst((q) => q.where({ id: heldId }))
      if (held) return held
    }
    const busy = new Set(overlapping(request).map((s) => s.roomId))
    return db.rooms
      .findMany((q) =>
        q.where({ centerId: request.centerId, status: "active" })
      )
      .toSorted((a, b) => a.capacity - b.capacity)
      .find((r) => !busy.has(r.id))
  }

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

  const checkOf = (
    request: PrivateRequest,
    center: Center
  ): PrivateRequestCheck => {
    const room = freeRoomOf(request)
    const lesson = lessonOf(request, room?.id ?? "")
    const eligibility = eligibilityFor(context, lookups, {
      session: lesson,
      center,
      personId: request.personId,
    })
    const owned = lookups.packagesOf(request.personId, center.organizationId)
    const paying =
      owned.find((p) => p.package.id === eligibility.packageIds[0]) ??
      owned
        .filter((p) => p.package.centerId === center.id)
        .toSorted((a, b) =>
          b.package.expiresOn.localeCompare(a.package.expiresOn)
        )[0]
    const schedules = db.instructorSchedules.findMany((q) =>
      q.where({ centerId: center.id })
    )
    const own = schedules.find((s) => s.personId === request.instructorId)
    const day = toCalendarDate(
      fromDate(new Date(request.startsAt), center.timeZone)
    )
    const hours = own?.week?.[(day.toDate("UTC").getUTCDay() + 6) % 7] ?? null
    const teaching = teachingProblem(
      lesson,
      "Özel ders",
      schedules,
      center.timeZone
    )
    const teaches = overlapping(request).some(
      (s) =>
        s.instructorId === request.instructorId ||
        s.assistantIds.includes(request.instructorId)
    )
    return {
      // Only an open request is checked against booking; a closed one keeps its outcome.
      refusal:
        request.status !== "pending"
          ? null
          : (eligibility.reason ??
            (eligibility.packageIds.length === 0 ? "no_package" : null)),
      credits: paying
        ? {
            packageName: paying.template.name,
            left:
              paying.package.creditsTotal === null
                ? null
                : Math.max(
                    0,
                    paying.package.creditsTotal - paying.package.creditsUsed
                  ),
          }
        : null,
      instructor: { available: teaching === null && !teaches, hours },
      roomId: room?.id ?? null,
      debt: debtOf(request.personId, center.organizationId),
      documents: db.pendingDocuments
        .findMany((q) =>
          q.where({
            personId: request.personId,
            organizationId: center.organizationId,
          })
        )
        .map((d) => d.name),
    }
  }

  const save = async (id: string, values: Partial<PrivateRequest>) => {
    const updated = await db.privateRequests.update((q) => q.where({ id }), {
      data(draft) {
        Object.assign(draft, values)
      },
    })
    return updated ?? problem("internal")
  }

  return [
    list(privateRequestsList, ({ centerId }) => {
      const center = lookups.centerOf(centerId)
      if (!center) return []
      // The desk's order: the newest request first, as members send them.
      return db.privateRequests
        .findMany((q) => q.where({ centerId }))
        .map((request): PrivateRequestItem =>
          Object.assign({ check: checkOf(request, center) }, request)
        )
    }),

    handle(privateRequestRespond, (input) =>
      write(async () => {
        const request = db.privateRequests.findFirst((q) =>
          q.where({ id: input.requestId })
        )
        if (!request) return problem("not_found")
        if (request.status !== "pending") return refuse("request_closed")
        const center = lookups.centerOf(request.centerId)
        if (!center) return problem("internal", "Center missing")
        const nowIso = now().toISOString()

        if (input.action === "decline") {
          return save(request.id, { status: "declined", reason: input.reason })
        }
        if (input.action === "propose") {
          if (input.startsAt <= nowIso) return refuse("in_past")
          return save(request.id, {
            status: "proposed",
            proposal: {
              startsAt: input.startsAt,
              answerBy: addMinutes(nowIso, answerHours * 60),
              message: input.message ?? null,
            },
          })
        }

        // Accept: the lesson is made at the asked time and the member booked into it.
        if (request.startsAt <= nowIso) return refuse("session_started")
        const check = checkOf(request, center)
        if (!check.instructor.available) return refuse("instructor_unavailable")
        if (check.roomId === null) return refuse("no_private_room")
        if (check.documents.length > 0) return refuse("documents_pending")
        const lesson = {
          ...lessonOf(request, check.roomId),
          id: ids("ses"),
        }
        const eligibility = eligibilityFor(context, lookups, {
          session: lesson,
          center,
          personId: request.personId,
        })
        if (eligibility.reason !== null) return refuse(eligibility.reason)
        const packageId = eligibility.packageIds[0]
        if (packageId === undefined) return refuse("no_package")
        await db.sessions.create(lesson)
        await db.bookings.create({
          id: ids("bkg"),
          sessionId: lesson.id,
          personId: request.personId,
          packageId,
          status: "booked",
          role: null,
          seat: null,
          isMakeup: false,
          priority: false,
          attendanceTakenBy: null,
          createdAt: nowIso,
        })
        // One lesson is set aside from the package; attendance spends it.
        await db.packages.update((q) => q.where({ id: packageId }), {
          data: drawCredit,
        })
        return save(request.id, {
          status: "accepted",
          roomId: lesson.roomId,
          sessionId: lesson.id,
        })
      })
    ),
  ]
}
