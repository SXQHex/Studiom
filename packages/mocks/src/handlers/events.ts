import type { Money } from "@workspace/contracts/primitives"
import {
  centerEventsList,
  eventCreate,
  type EventListItem,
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

/**
 * Etkinlikler (target `etkinlikler`): the center's workshops and practice nights with
 * their places and unpaid fees, and a new event saved as a draft.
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
    endsAt: string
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
          e.roomId === roomId &&
          e.status !== "cancelled" &&
          e.startsAt < endsAt &&
          startsAt < e.endsAt
      )
    ).length > 0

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

    handle(eventCreate, (input) =>
      write(async () => {
        const center = lookups.centerOf(input.centerId)
        if (!center) return problem("not_found")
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
          if (roomTaken(center.id, room.id, input.startsAt, input.endsAt)) {
            return refuse("room_busy")
          }
        }
        if (input.kind === "workshop" && input.fee === null) {
          return refuse("missing_field")
        }
        if (input.kind === "practice" && input.templateIds.length === 0) {
          return refuse("missing_field")
        }
        return db.events.create({
          id: ids("evt"),
          centerId: center.id,
          title: input.title,
          kind: input.kind,
          status: "draft",
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          roomId: input.roomId,
          capacity: input.capacity,
          fee: input.kind === "practice" ? null : input.fee,
          templateIds: input.kind === "practice" ? input.templateIds : [],
          instructorIds: input.instructorIds,
          documentId: input.kind === "practice" ? null : input.documentId,
          cancelReason: null,
        })
      })
    ),
  ]
}
