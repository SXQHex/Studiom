import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { id, utcDateTime } from "./primitives"
import { booking, session } from "./schedule"

/**
 * The center's front desk: private session requests, waiting list offers and the
 * inbox. Reads and the results screens show; rules stay with the backend (ADR-024).
 */

/** A member asks an instructor for a private session at one of a few times. */
export const privateRequest = z.object({
  id,
  centerId: id,
  personId: id,
  personName: z.string().min(1),
  instructorId: id,
  disciplineId: id,
  /** One to three times the member can come, earliest first. */
  preferredStarts: z.array(utcDateTime).min(1).max(3),
  durationMinutes: z.number().int().min(15).max(240),
  note: z.string().nullable(),
  status: z.enum(["pending", "proposed", "accepted", "declined"]),
  /** The time the center accepted or proposed. */
  agreedStartsAt: utcDateTime.nullable(),
  /** Why the center declined, or what it wrote with a proposal. */
  response: z.string().nullable(),
  createdAt: utcDateTime,
})
export type PrivateRequest = z.infer<typeof privateRequest>

export const privateRequestsList = defineOperation("private_requests_list_v1", {
  request: z.object({ centerId: id }),
  response: listResponse(privateRequest),
})

export const privateRequestRespond = defineOperation(
  "private_request_respond_v1",
  {
    request: z.discriminatedUnion("action", [
      z.object({
        requestId: id,
        action: z.literal("accept"),
        startsAt: utcDateTime,
      }),
      z.object({
        requestId: id,
        action: z.literal("propose"),
        startsAt: utcDateTime,
        message: z.string().trim().min(1).optional(),
      }),
      z.object({
        requestId: id,
        action: z.literal("decline"),
        reason: z.string().trim().min(1),
      }),
    ]),
    response: privateRequest,
  }
)

/** A place offered to the first person waiting; it lapses at `expiresAt`. */
export const waitlistOffer = z.object({
  bookingId: id,
  offeredAt: utcDateTime,
  expiresAt: utcDateTime,
})
export type WaitlistOffer = z.infer<typeof waitlistOffer>

/** One person waiting for an upcoming session, in queue order. */
export const waitlistEntry = z.object({
  booking,
  session,
  name: z.string().min(1),
  /** 1 is the next to be offered a place. */
  position: z.number().int().positive(),
  offer: waitlistOffer.nullable(),
})
export type WaitlistEntry = z.infer<typeof waitlistEntry>

export const waitlistsList = defineOperation("waitlists_list_v1", {
  request: z.object({ centerId: id }),
  response: listResponse(waitlistEntry),
})

/** Offers the place for a limited time; the member accepts in their own shell. */
export const waitlistOfferCreate = defineOperation("waitlist_offer_create_v1", {
  request: z.object({
    bookingId: id,
    hours: z.number().int().min(1).max(48),
  }),
  response: waitlistOffer,
})

export const inboxMessage = z.object({
  id,
  centerId: id,
  /** The member who wrote, when the address belongs to one. */
  personId: id.nullable(),
  fromName: z.string().min(1),
  fromEmail: z.email(),
  channel: z.enum(["email", "public_form", "app"]),
  subject: z.string().min(1),
  body: z.string().min(1),
  receivedAt: utcDateTime,
  readAt: utcDateTime.nullable(),
  archivedAt: utcDateTime.nullable(),
})
export type InboxMessage = z.infer<typeof inboxMessage>

export const inboxFolder = z.enum(["inbox", "archive"])
export type InboxFolder = z.infer<typeof inboxFolder>

export const inboxList = defineOperation("inbox_list_v1", {
  request: z.object({ centerId: id, folder: inboxFolder }),
  response: listResponse(inboxMessage),
})

export const inboxUpdate = defineOperation("inbox_update_v1", {
  request: z.object({
    messageId: id,
    read: z.boolean().optional(),
    archived: z.boolean().optional(),
  }),
  response: inboxMessage,
})
