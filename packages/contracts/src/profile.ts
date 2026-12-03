import { z } from "zod"

import { debt, payment, soldPackage } from "./commerce"
import { defineOperation, listResponse } from "./operation"
import { binding, person } from "./person"
import { calendarDate, id, money, utcDateTime } from "./primitives"
import { booking, session } from "./schedule"

/** One person inside one organization. */
export const personProfile = z.object({
  person,
  bindings: z.array(binding),
  packages: z.array(soldPackage),
  bookings: z.array(z.object({ booking, session })),
  finance: z.object({ payments: z.array(payment), debts: z.array(debt) }),
  /** The organization's published documents and whether this person accepted them. */
  documents: z.array(
    z.object({
      id,
      title: z.string().min(1),
      version: z.number().int().positive(),
      acceptedAt: utcDateTime.nullable(),
    })
  ),
})
export type PersonProfile = z.infer<typeof personProfile>

export const peopleProfile = defineOperation("people_profile_v1", {
  request: z.object({ organizationId: id, personId: id }),
  response: personProfile,
})

const invitation = z.object({ person, binding })

/**
 * Invites a member to a center by e-mail; accounts only start from an invitation
 * (ADR-004). The member completes their name and phone; until then the name is read
 * from the address (target `memberAdd`). `activate` makes the member active once the
 * invitation is accepted.
 */
export const peopleInvite = defineOperation("people_invite_v1", {
  request: z.object({
    centerId: id,
    email: z.email(),
    activate: z.boolean(),
  }),
  response: invitation,
})

export const peopleInviteResend = defineOperation("people_invite_resend_v1", {
  request: z.object({ organizationId: id, personId: id }),
  response: invitation,
})

/** What a member holds now: a period, counted lessons, or nothing yet (target `hakCell`). */
export const memberCredit = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("period"),
    until: calendarDate,
    ended: z.boolean(),
  }),
  z.object({
    kind: z.literal("count"),
    left: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  z.object({ kind: z.literal("none") }),
])
export type MemberCredit = z.infer<typeof memberCredit>

/** One row of the center's member list (target `uyeler`). */
export const centerMember = z.object({
  /** The person's id. */
  id,
  name: z.string().min(1),
  /** Null for a record a manager entered without one. */
  email: z.email().nullable(),
  /** Holds a package that still runs; the target lists the rest as Pasif. */
  active: z.boolean(),
  packageName: z.string().nullable(),
  credit: memberCredit,
  /** The member's next booked class. */
  next: utcDateTime.nullable(),
  debt: money.nullable(),
})
export type CenterMember = z.infer<typeof centerMember>

export const centerMembersList = defineOperation("center_members_list_v1", {
  request: z.object({
    centerId: id,
    query: z.string().optional(),
    status: z.enum(["active", "passive"]).optional(),
  }),
  response: listResponse(centerMember).extend({
    /** Active members of the organization, counted against the plan. */
    activeCount: z.number().int().nonnegative(),
    /** The plan's active member limit; null when unlimited. */
    limit: z.number().int().positive().nullable(),
    /** Open suggestions of Kişileri birleştir: members entered more than once. */
    mergeSuggestions: z.number().int().nonnegative(),
  }),
})
