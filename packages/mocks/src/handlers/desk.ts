import {
  inboxList,
  inboxUpdate,
  privateRequestRespond,
  privateRequestsList,
  waitlistOfferCreate,
  waitlistsList,
  type WaitlistEntry,
} from "@workspace/contracts/desk"
import type { Operation } from "@workspace/contracts/operation"
import type { RequestHandler } from "msw"
import type { z } from "zod"

import { addMinutes } from "../seed/clock"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** The list helper of `createHandlers`: answers the `empty` scenario and pages. */
export type ListHandler = <Request extends z.ZodType>(
  op: Operation<Request>,
  items: (input: z.output<Request>) => readonly unknown[]
) => RequestHandler

/** Private session requests, waiting list offers and the center inbox. */
export function deskHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  list: ListHandler
) {
  const { db, now } = context

  const nameOf = (personId: string) => {
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    return person ? `${person.firstName} ${person.lastName}` : ""
  }

  const waitlistOf = (centerId: string): WaitlistEntry[] => {
    const nowIso = now().toISOString()
    const upcoming = db.sessions
      .findMany((q) => q.where({ centerId, status: "scheduled" }), {
        orderBy: { startsAt: "asc" },
      })
      .filter((s) => s.startsAt > nowIso)
    return upcoming.flatMap((session) =>
      lookups
        .bookingsOfSession(session.id)
        .filter((b) => b.status === "waitlisted")
        .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((booking, index) => {
          const offer =
            db.waitlistOffers.findFirst((q) =>
              q.where({ bookingId: booking.id })
            ) ?? null
          return {
            booking,
            session,
            name: nameOf(booking.personId),
            position: index + 1,
            // A lapsed offer no longer holds the place.
            offer: offer && offer.expiresAt > nowIso ? offer : null,
          }
        })
    )
  }

  return [
    list(privateRequestsList, ({ centerId }) =>
      db.privateRequests
        .findMany((q) => q.where({ centerId }))
        // Open requests first, then the newest.
        .toSorted(
          (a, b) =>
            Number(a.status !== "pending") - Number(b.status !== "pending") ||
            b.createdAt.localeCompare(a.createdAt)
        )
    ),

    handle(privateRequestRespond, (input) =>
      write(async () => {
        const request = db.privateRequests.findFirst((q) =>
          q.where({ id: input.requestId })
        )
        if (!request) return problem("not_found")
        if (request.status === "accepted" || request.status === "declined") {
          return refuse("request_closed")
        }
        const updated = await db.privateRequests.update(
          (q) => q.where({ id: request.id }),
          {
            data(draft) {
              if (input.action === "decline") {
                draft.status = "declined"
                draft.response = input.reason
                draft.agreedStartsAt = null
              } else {
                draft.status =
                  input.action === "accept" ? "accepted" : "proposed"
                draft.agreedStartsAt = input.startsAt
                draft.response =
                  input.action === "propose" ? (input.message ?? null) : null
              }
            },
          }
        )
        return updated ?? problem("internal")
      })
    ),

    list(waitlistsList, ({ centerId }) => waitlistOf(centerId)),

    handle(waitlistOfferCreate, ({ bookingId, hours }) =>
      write(async () => {
        const booking = db.bookings.findFirst((q) => q.where({ id: bookingId }))
        if (!booking) return problem("not_found")
        if (booking.status !== "waitlisted") return refuse("not_waitlisted")
        const session = lookups.sessionById(booking.sessionId)
        if (!session) return problem("internal", "Session missing")
        const nowIso = now().toISOString()
        if (session.startsAt <= nowIso) return refuse("session_started")
        const running = db.waitlistOffers.findFirst((q) =>
          q.where({ bookingId })
        )
        if (running && running.expiresAt > nowIso) return running
        // The offer never outlives the session's start.
        const until = addMinutes(nowIso, hours * 60)
        const offer = {
          bookingId,
          offeredAt: nowIso,
          expiresAt: until < session.startsAt ? until : session.startsAt,
        }
        if (running) {
          await db.waitlistOffers.update((q) => q.where({ bookingId }), {
            data(draft) {
              Object.assign(draft, offer)
            },
          })
        } else {
          await db.waitlistOffers.create(offer)
        }
        return offer
      })
    ),

    list(inboxList, ({ centerId, folder }) =>
      db.inboxMessages
        .findMany((q) => q.where({ centerId }), {
          orderBy: { receivedAt: "desc" },
        })
        .filter((m) => (folder === "archive") === (m.archivedAt !== null))
    ),

    handle(inboxUpdate, ({ messageId, read, archived }) =>
      write(async () => {
        const message = db.inboxMessages.findFirst((q) =>
          q.where({ id: messageId })
        )
        if (!message) return problem("not_found")
        const at = now().toISOString()
        const updated = await db.inboxMessages.update(
          (q) => q.where({ id: messageId }),
          {
            data(draft) {
              if (read !== undefined) draft.readAt = read ? at : null
              if (archived !== undefined) {
                draft.archivedAt = archived ? at : null
                // Archiving reads it.
                if (archived) draft.readAt = draft.readAt ?? at
              }
            },
          }
        )
        return updated ?? problem("internal")
      })
    ),
  ]
}
