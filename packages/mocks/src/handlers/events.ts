import type { Center } from "@workspace/contracts/organization"
import type { Money } from "@workspace/contracts/primitives"
import {
  centerEventsList,
  eventAttendanceClose,
  eventAttendanceCorrect,
  eventAttendanceMark,
  eventAttendanceStart,
  eventCancel,
  eventCandidates,
  eventComplete,
  eventCreate,
  eventDetail,
  eventDutyVerify,
  eventPublish,
  eventRegister,
  eventRegistrationCancel,
  eventRegistrationPay,
  eventUpdate,
  type EventAttendance,
  type EventCandidateBlock,
  type EventListItem,
  type EventRegistration,
  type StudioEvent,
} from "@workspace/contracts/schedule"

import { localToday } from "../seed/clock"
import type { ListHandler } from "./desk"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** What an event's sheet sends: the fields a draft and a change share. */
type EventFields = Omit<
  StudioEvent,
  "id" | "centerId" | "status" | "cancelReason"
>

const emptyAttendance = (eventId: string): EventAttendance => ({
  eventId,
  actualStart: null,
  reason: null,
  closedAt: null,
  verifiedInstructorIds: [],
})

/** The event's start as the center's clock reads it ("20:00"). */
const clockAt = (utc: string, center: Center) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: center.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(utc))

/** The fields of a draft or a change, as the event keeps them. */
const fieldsOf = (input: EventFields): EventFields => ({
  ...input,
  fee: input.kind === "practice" ? null : input.fee,
  templateIds: input.kind === "practice" ? input.templateIds : [],
  documentId: input.kind === "practice" ? null : input.documentId,
})

/**
 * Etkinlikler (target `etkinlikler`, `etkinlik`): the center's workshops and practice
 * nights with their places and unpaid fees, a new event saved as a draft, and one event's
 * desk: places, payments, attendance and the teachers' duties.
 */
export function eventHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids,
  list: ListHandler
) {
  const { db, now } = context

  const itemOf = (event: StudioEvent, currency: Money["currency"]) => {
    const active = db.eventRegistrations.findMany((q) =>
      q.where({ eventId: event.id, status: "active" })
    )
    const due = active.filter((r) => r.payment === "due")
    return Object.assign(
      {
        registered: active.length,
        due: {
          count: due.length,
          amount: {
            amountMinor: due.reduce(
              (sum, r) => sum + (r.amount?.amountMinor ?? 0),
              0
            ),
            currency,
          },
        },
      },
      event
    ) satisfies EventListItem
  }

  /** What already holds the room then: a class or another event that goes on. */
  const roomTaken = (
    centerId: string,
    roomId: string,
    startsAt: string,
    endsAt: string,
    eventId: string | null = null
  ) =>
    db.sessions.findMany((q) =>
      q.where(
        (s) =>
          s.centerId === centerId &&
          s.roomId === roomId &&
          s.status === "scheduled" &&
          s.startsAt < endsAt &&
          startsAt < s.endsAt
      )
    ).length > 0 ||
    db.events.findMany((q) =>
      q.where(
        (e) =>
          e.centerId === centerId &&
          e.id !== eventId &&
          e.roomId === roomId &&
          e.status !== "cancelled" &&
          e.startsAt < endsAt &&
          startsAt < e.endsAt
      )
    ).length > 0

  const nameOf = (personId: string) => {
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    return person ? `${person.firstName} ${person.lastName}` : ""
  }

  /** The package a member holds now, or their last one: the target's "Hak". */
  const packageOf = (personId: string, center: Center) => {
    const held = lookups
      .packagesOf(personId, center.organizationId)
      .toSorted((a, b) =>
        b.package.expiresOn.localeCompare(a.package.expiresOn)
      )
    return held.find((p) => p.package.status === "active") ?? held[0]
  }

  const eventAt = (eventId: string) => {
    const event = db.events.findFirst((q) => q.where({ id: eventId }))
    if (!event) return problem("not_found")
    const center = lookups.centerOf(event.centerId)
    if (!center) return problem("internal", "Center missing")
    return { event, center }
  }

  const activeOf = (eventId: string) =>
    db.eventRegistrations.findMany((q) =>
      q.where({ eventId, status: "active" })
    )

  const attendanceOf = (eventId: string) =>
    db.eventAttendances.findFirst((q) => q.where({ eventId })) ??
    emptyAttendance(eventId)

  const saveAttendance = async (
    eventId: string,
    change: Partial<Omit<EventAttendance, "eventId">>
  ) => {
    const next = { ...attendanceOf(eventId), ...change }
    const saved = await db.eventAttendances.update(
      (q) => q.where({ eventId }),
      {
        data: (a) => {
          Object.assign(a, change)
        },
      }
    )
    return saved ?? (await db.eventAttendances.create(next))
  }

  const update = async (eventId: string, change: Partial<StudioEvent>) => {
    const saved = await db.events.update((q) => q.where({ id: eventId }), {
      data: (e) => {
        Object.assign(e, change)
      },
    })
    return saved ?? problem("not_found")
  }

  const updatePlace = async (
    registrationId: string,
    change: Partial<EventRegistration>
  ) => {
    const saved = await db.eventRegistrations.update(
      (q) => q.where({ id: registrationId }),
      {
        data: (r) => {
          Object.assign(r, change)
        },
      }
    )
    return saved ?? problem("not_found")
  }

  /** The event's day has come at the center: attendance opens, it can be completed. */
  const begun = (event: StudioEvent, center: Center) =>
    localToday(new Date(event.startsAt), center.timeZone).compare(
      localToday(now(), center.timeZone)
    ) <= 0

  /** The member's open debt: a warning only, it takes no place away (ADR-021). */
  const debtOf = (center: Center, personId: string) => {
    const debts = db.debts.findMany((q) =>
      q.where({
        personId,
        organizationId: center.organizationId,
        status: "open",
      })
    )
    if (debts.length === 0) return null
    return {
      amountMinor: debts.reduce((sum, d) => sum + d.amount.amountMinor, 0),
      currency: center.currency,
    }
  }

  /** Why the member cannot take a place, in the target's order (`eligible`). */
  const blockOf = (
    event: StudioEvent,
    center: Center,
    personId: string
  ): EventCandidateBlock | null => {
    const held = lookups
      .packagesOf(personId, center.organizationId)
      .filter((p) => p.package.status === "active")
    if (held.length === 0) return { reason: "inactive_member" }
    if (
      event.kind === "practice" &&
      !held.some((p) => event.templateIds.includes(p.package.templateId))
    ) {
      return { reason: "no_package" }
    }
    const documentId = event.documentId
    if (documentId !== null) {
      const document = db.documents.findFirst((q) =>
        q.where({ id: documentId })
      )
      const pending = db.pendingDocuments.findMany((q) =>
        q.where({ personId, organizationId: center.organizationId })
      )
      if (document && pending.some((d) => d.name.startsWith(document.title))) {
        return { reason: "documents_pending" }
      }
    }
    return null
  }

  /** The checks of the sheet and of "Yayınla": day, hours, room, places and fee. */
  const checkFields = (
    center: Center,
    input: EventFields,
    event: StudioEvent | null
  ) => {
    // Like the target, only an earlier day is in the past: a draft for later today is fine.
    const day = localToday(new Date(input.startsAt), center.timeZone)
    if (day.compare(localToday(now(), center.timeZone)) < 0) {
      return refuse("in_past")
    }
    if (input.endsAt <= input.startsAt) return problem("invalid")
    if (input.roomId !== null) {
      const roomId = input.roomId
      const room = db.rooms.findFirst((q) =>
        q.where({ id: roomId, centerId: center.id, status: "active" })
      )
      if (!room) return refuse("invalid_room")
      if (input.capacity === null || input.capacity > room.capacity) {
        return refuse("over_room_limit")
      }
      if (
        roomTaken(
          center.id,
          room.id,
          input.startsAt,
          input.endsAt,
          event?.id ?? null
        )
      ) {
        return refuse("room_busy")
      }
    }
    if (
      event !== null &&
      input.capacity !== null &&
      input.capacity < activeOf(event.id).length
    ) {
      return refuse("capacity_below_booked")
    }
    if (input.kind === "workshop" && input.fee === null) {
      return refuse("missing_field")
    }
    if (input.kind === "practice" && input.templateIds.length === 0) {
      return refuse("missing_field")
    }
    return null
  }

  return [
    list(centerEventsList, ({ centerId }) => {
      const center = lookups.centerOf(centerId)
      if (!center) return []
      return db.events
        .findMany((q) => q.where({ centerId }), {
          orderBy: { startsAt: "asc" },
        })
        .map((event) => itemOf(event, center.currency))
    }),

    handle(eventCreate, ({ centerId, ...input }) =>
      write(async () => {
        const center = lookups.centerOf(centerId)
        if (!center) return problem("not_found")
        const fields = fieldsOf(input)
        const refusal = checkFields(center, fields, null)
        if (refusal) return refusal
        const id = ids("evt")
        await db.eventAttendances.create(emptyAttendance(id))
        return db.events.create({
          id,
          centerId: center.id,
          status: "draft",
          cancelReason: null,
          ...fields,
        })
      })
    ),

    handle(eventUpdate, ({ eventId, ...input }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event, center } = found
        if (event.status !== "draft" && event.status !== "published") {
          return problem("invalid")
        }
        const fields = fieldsOf(input)
        const refusal = checkFields(center, fields, event)
        if (refusal) return refusal
        return update(event.id, fields)
      })
    ),

    handle(eventDetail, ({ eventId }) => {
      const found = eventAt(eventId)
      if ("status" in found) return found
      const { event, center } = found
      const places = db.eventRegistrations
        .findMany((q) => q.where({ eventId }))
        .map((r) =>
          Object.assign(
            {
              name: nameOf(r.personId),
              packageName: packageOf(r.personId, center)?.template.name ?? null,
            },
            r
          )
        )
      const documentId = event.documentId
      return {
        event,
        places,
        attendance: attendanceOf(event.id),
        productNames: event.templateIds.flatMap(
          (templateId) =>
            db.packageTemplates.findFirst((q) => q.where({ id: templateId }))
              ?.name ?? []
        ),
        documentTitle:
          documentId === null
            ? null
            : (db.documents.findFirst((q) => q.where({ id: documentId }))
                ?.title ?? null),
        duty: event.instructorIds.map((instructorId) => ({
          instructorId,
          name: nameOf(instructorId),
        })),
      }
    }),

    handle(eventCandidates, ({ eventId }) => {
      const found = eventAt(eventId)
      if ("status" in found) return found
      const { event, center } = found
      const placed = new Set(activeOf(eventId).map((r) => r.personId))
      const items = db.bindings
        .findMany((q) =>
          q.where({
            scope: "member",
            status: "active",
            homeCenterId: center.id,
          })
        )
        .map((b) => b.personId)
        .filter((personId) => !placed.has(personId))
        .map((personId) => ({
          personId,
          name: nameOf(personId),
          packageName: packageOf(personId, center)?.template.name ?? null,
          block: blockOf(event, center, personId),
          debt: debtOf(center, personId),
        }))
        .toSorted((a, b) => a.name.localeCompare(b.name, "tr"))
      return { items, total: items.length }
    }),

    handle(eventRegister, ({ eventId, personId, payment, method }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event, center } = found
        if (event.status !== "published") return problem("invalid")
        if (activeOf(eventId).some((r) => r.personId === personId)) {
          return refuse("already_booked")
        }
        if (
          event.capacity !== null &&
          activeOf(eventId).length >= event.capacity
        ) {
          return refuse("full")
        }
        const block = blockOf(event, center, personId)
        if (block) {
          return refuse(
            block.reason === "inactive_member" ? "not_a_member" : block.reason
          )
        }
        const fee = event.fee
        if (fee !== null && payment === null) return problem("invalid")
        const paid = fee !== null && payment === "paid"
        return db.eventRegistrations.create({
          id: ids("ereg"),
          eventId,
          personId,
          status: "active",
          payment: fee === null ? "free" : (payment ?? "due"),
          amount: fee,
          method: paid ? (method ?? "transfer") : null,
          warning: null,
          mark: null,
          cancelReason: null,
        })
      })
    ),

    handle(eventRegistrationPay, ({ registrationId, method }) =>
      write(async () => {
        const place = db.eventRegistrations.findFirst((q) =>
          q.where({ id: registrationId })
        )
        if (!place) return problem("not_found")
        if (place.status !== "active" || place.payment !== "due") {
          return problem("invalid")
        }
        return updatePlace(place.id, { payment: "paid", method })
      })
    ),

    handle(eventRegistrationCancel, ({ registrationId, reason }) =>
      write(async () => {
        const place = db.eventRegistrations.findFirst((q) =>
          q.where({ id: registrationId })
        )
        if (!place) return problem("not_found")
        if (place.status !== "active") return problem("invalid")
        return updatePlace(place.id, {
          status: "cancelled",
          cancelReason: reason,
        })
      })
    ),

    handle(eventPublish, ({ eventId }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event, center } = found
        if (event.status !== "draft") return problem("invalid")
        const refusal = checkFields(center, event, event)
        if (refusal) return refusal
        return update(event.id, { status: "published" })
      })
    ),

    handle(eventCancel, ({ eventId, reason }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event } = found
        if (event.status !== "published") return problem("invalid")
        await Promise.all(
          activeOf(eventId).map((place) =>
            updatePlace(place.id, { status: "cancelled", cancelReason: reason })
          )
        )
        return update(event.id, { status: "cancelled", cancelReason: reason })
      })
    ),

    handle(eventComplete, ({ eventId }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event, center } = found
        if (event.status !== "published") return problem("invalid")
        if (!begun(event, center)) return refuse("in_past")
        const attendance = attendanceOf(eventId)
        if (attendance.closedAt === null) return refuse("attendance_not_closed")
        if (
          !event.instructorIds.every((i) =>
            attendance.verifiedInstructorIds.includes(i)
          )
        ) {
          return problem("invalid")
        }
        if (activeOf(eventId).some((r) => r.payment === "due")) {
          return refuse("open_debt")
        }
        return update(event.id, { status: "done" })
      })
    ),

    handle(eventAttendanceStart, ({ eventId, actualStart, reason }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event, center } = found
        if (event.status !== "published" || !begun(event, center)) {
          return refuse("attendance_not_open")
        }
        const attendance = attendanceOf(eventId)
        if (attendance.actualStart !== null) return problem("invalid")
        if (
          actualStart !== clockAt(event.startsAt, center) &&
          reason === null
        ) {
          return refuse("reason_required")
        }
        return saveAttendance(eventId, { actualStart, reason })
      })
    ),

    handle(eventAttendanceMark, ({ registrationId, mark }) =>
      write(async () => {
        const place = db.eventRegistrations.findFirst((q) =>
          q.where({ id: registrationId })
        )
        if (!place) return problem("not_found")
        const attendance = attendanceOf(place.eventId)
        if (attendance.actualStart === null) {
          return refuse("attendance_not_open")
        }
        if (attendance.closedAt !== null) return refuse("attendance_closed")
        if (place.status !== "active") return problem("invalid")
        return updatePlace(place.id, { mark })
      })
    ),

    handle(eventAttendanceClose, ({ eventId }) =>
      write(async () => {
        const attendance = attendanceOf(eventId)
        if (attendance.actualStart === null) {
          return refuse("attendance_not_open")
        }
        if (attendance.closedAt !== null) return refuse("attendance_closed")
        const active = activeOf(eventId)
        if (active.length === 0 || active.some((r) => r.mark === null)) {
          return refuse("attendance_incomplete")
        }
        return saveAttendance(eventId, { closedAt: now().toISOString() })
      })
    ),

    handle(eventAttendanceCorrect, ({ eventId, actualStart, reason, marks }) =>
      write(async () => {
        const attendance = attendanceOf(eventId)
        if (attendance.closedAt === null) {
          return refuse("attendance_not_closed")
        }
        const active = activeOf(eventId)
        if (
          marks.some(
            ({ registrationId }) => !active.some((r) => r.id === registrationId)
          )
        ) {
          return problem("invalid")
        }
        await Promise.all(
          marks.map(({ registrationId, mark }) =>
            updatePlace(registrationId, { mark })
          )
        )
        return saveAttendance(eventId, { actualStart, reason })
      })
    ),

    handle(eventDutyVerify, ({ eventId, instructorId }) =>
      write(async () => {
        const found = eventAt(eventId)
        if ("status" in found) return found
        const { event } = found
        if (!event.instructorIds.includes(instructorId)) {
          return refuse("invalid_instructor")
        }
        const attendance = attendanceOf(eventId)
        if (event.status !== "published" || attendance.closedAt === null) {
          return refuse("attendance_not_closed")
        }
        return saveAttendance(eventId, {
          verifiedInstructorIds: [
            ...new Set([...attendance.verifiedInstructorIds, instructorId]),
          ],
        })
      })
    ),
  ]
}
