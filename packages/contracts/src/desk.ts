import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { id, money, utcDateTime } from "./primitives"
import { ruleReason } from "./rules"
import { booking, session } from "./schedule"

/**
 * The center's front desk: private session requests, waiting list offers and the
 * inbox. Reads and the results screens show; rules stay with the backend (ADR-024).
 */

/**
 * A member asks an instructor for a private lesson at a time (target `talepler`). It is a
 * request, not a booking: accepting it creates the session and books the member.
 */
export const privateRequestStatus = z.enum([
  "pending",
  "proposed",
  "accepted",
  "declined",
  "withdrawn",
])
export type PrivateRequestStatus = z.infer<typeof privateRequestStatus>

export const privateRequest = z.object({
  id,
  centerId: id,
  personId: id,
  personName: z.string().min(1),
  instructorId: id,
  disciplineId: id,
  /** The time the member asked for. */
  startsAt: utcDateTime,
  durationMinutes: z.number().int().min(15).max(240),
  note: z.string().nullable(),
  status: privateRequestStatus,
  /** Another time the center proposed; the request ends if the member does not answer. */
  proposal: z
    .object({
      startsAt: utcDateTime,
      answerBy: utcDateTime,
      message: z.string().nullable(),
    })
    .nullable(),
  /** Why the center declined; the member reads it. */
  reason: z.string().nullable(),
  /** Who closed a withdrawn request: the member, or the member turning a proposal down. */
  withdrawnBy: z.enum(["member", "proposal_declined"]).nullable(),
  /** Where the accepted lesson is held, and the session it made. */
  roomId: id.nullable(),
  sessionId: id.nullable(),
  createdAt: utcDateTime,
})
export type PrivateRequest = z.infer<typeof privateRequest>

/**
 * What the desk reads before accepting: the member's credits and what would stop the
 * lesson (teacher's hours, a free private room, open debt, documents to accept).
 */
export const privateRequestCheck = z.object({
  /**
   * Why booking the member refuses the lesson (a package that cannot pay it, an expired
   * or frozen one); null when it can be booked, and on a request that is no longer open.
   */
  refusal: ruleReason.nullable(),
  credits: z
    .object({
      packageName: z.string().min(1),
      /** Lessons left; null for an unlimited package. */
      left: z.number().int().nonnegative().nullable(),
    })
    .nullable(),
  instructor: z.object({
    available: z.boolean(),
    /** The teacher's hours that day, when they teach at all. */
    hours: z.object({ from: z.string(), to: z.string() }).nullable(),
  }),
  /** The free private room at that time, if any. */
  roomId: id.nullable(),
  debt: money.nullable(),
  /** Documents the member still has to accept before booking ("Kayıt … v3"). */
  documents: z.array(z.string().min(1)),
})
export type PrivateRequestCheck = z.infer<typeof privateRequestCheck>

export const privateRequestItem = privateRequest.extend({
  check: privateRequestCheck,
})
export type PrivateRequestItem = z.infer<typeof privateRequestItem>

export const privateRequestsList = defineOperation("private_requests_list_v1", {
  request: z.object({ centerId: id }),
  response: listResponse(privateRequestItem),
})

export const privateRequestRespond = defineOperation(
  "private_request_respond_v1",
  {
    request: z.discriminatedUnion("action", [
      /** Creates the lesson at the asked time and books the member. */
      z.object({ requestId: id, action: z.literal("accept") }),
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
