import type { Binding } from "@workspace/contracts/person"
import {
  announcementDelete,
  announcementPublish,
  announcementSave,
  organizationCreate,
  organizationResume,
  organizationSuspend,
  ownerInviteResend,
  planVersionPublish,
  platformMemberInvite,
  platformMemberRemove,
  platformMemberRoleChange,
  subscriptionGraceGrant,
  subscriptionPlanChange,
  subscriptionTrialExtend,
  supportSessionCurrent,
  supportSessionElevate,
  supportSessionEnd,
  supportSessionStart,
  tenantNoteAdd,
  type SupportSession,
} from "@workspace/contracts/platform"

import type { MockDb } from "../store"
import { settingsOf } from "./settings"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"
import { createPlatformAudit } from "./platform-audit"

const minuteMs = 60_000

/** The person's support session that has neither ended nor run out. */
export function runningSupportOf(
  db: MockDb,
  personId: string,
  now: Date
): SupportSession | null {
  // By id: two people may share a name.
  return (
    db.supportSessions
      .findMany((q) => q.where({ operatorId: personId, endedAt: null }))
      .find((s) => Date.parse(s.expiresAt) > now.getTime()) ?? null
  )
}

/**
 * The binding the Yönetim shell opens with while a session runs. It lives only in
 * the session answer; the tenant's people lists never show it (ADR-001).
 */
export function supportBindingOf(
  session: SupportSession,
  personId: string
): Binding {
  return {
    id: `bnd_support_${session.id}`,
    personId,
    status: "active",
    createdAt: session.startedAt,
    scope: "organization",
    organizationId: session.organizationId,
    role: "owner",
  }
}

/** Platform writes stay open in a read-only support session; they are not the tenant's. */
const platformWrites = new Set(
  [
    announcementDelete,
    announcementPublish,
    announcementSave,
    organizationCreate,
    organizationResume,
    organizationSuspend,
    ownerInviteResend,
    planVersionPublish,
    platformMemberInvite,
    platformMemberRemove,
    platformMemberRoleChange,
    subscriptionGraceGrant,
    subscriptionPlanChange,
    subscriptionTrialExtend,
    tenantNoteAdd,
  ].map((op) => op.name)
)

/**
 * Whether an operation changes the tenant. Reads are named by their verb; every
 * other operation counts as a write, so a new one is refused until listed.
 */
export function writesTenant(name: string) {
  if (/_(list|get|current|profile|preview|health)_v\d+$/.test(name))
    return false
  if (name.startsWith("auth_") || name.startsWith("support_")) return false
  return !platformWrites.has(name)
}

/**
 * The organizations a request's body points at, by the ids it carries. A write
 * reaches the supported tenant only through one of them; the person's own
 * organizations and their Ben stay writable during a support session.
 */
export function targetOrganizations(db: MockDb, body: unknown): Set<string> {
  const found = new Set<string>()
  const orgOf: Record<string, (id: string) => string | undefined> = {
    organizationId: (id) => id,
    centerId: (id) =>
      db.centers.findFirst((q) => q.where({ id }))?.organizationId,
    roomId: (id) => {
      const room = db.rooms.findFirst((q) => q.where({ id }))
      return room ? orgOf.centerId?.(room.centerId) : undefined
    },
    sessionId: (id) => {
      const session = db.sessions.findFirst((q) => q.where({ id }))
      return session ? orgOf.centerId?.(session.centerId) : undefined
    },
    bookingId: (id) => {
      const booking = db.bookings.findFirst((q) => q.where({ id }))
      return booking ? orgOf.sessionId?.(booking.sessionId) : undefined
    },
    packageId: (id) =>
      db.packages.findFirst((q) => q.where({ id }))?.organizationId,
    templateId: (id) =>
      db.packageTemplates.findFirst((q) => q.where({ id }))?.organizationId,
    leadId: (id) => db.leads.findFirst((q) => q.where({ id }))?.organizationId,
    debtId: (id) => db.debts.findFirst((q) => q.where({ id }))?.organizationId,
    paymentId: (id) =>
      db.payments.findFirst((q) => q.where({ id }))?.organizationId,
    messageId: (id) => {
      const message = db.inboxMessages.findFirst((q) => q.where({ id }))
      return message ? orgOf.centerId?.(message.centerId) : undefined
    },
    requestId: (id) => {
      const request = db.privateRequests.findFirst((q) => q.where({ id }))
      return request ? orgOf.centerId?.(request.centerId) : undefined
    },
  }
  const walk = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item)
      return
    }
    if (typeof value !== "object" || value === null) return
    for (const [key, inner] of Object.entries(value)) {
      const resolve = orgOf[key]
      if (resolve && typeof inner === "string") {
        const organizationId = resolve(inner)
        if (organizationId !== undefined) found.add(organizationId)
      } else {
        walk(inner)
      }
    }
  }
  walk(body)
  return found
}

export function supportHandlers(
  context: MockContext,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now } = context
  const record = createPlatformAudit(context, ids)
  const operator = () => {
    const personId = auth.get()
    const person = personId
      ? db.people.findFirst((q) => q.where({ id: personId }))
      : undefined
    const platform = personId
      ? db.bindings
          .findMany((q) => q.where({ personId, status: "active" }))
          .find((b) => b.scope === "platform")
      : undefined
    return person && platform?.scope === "platform"
      ? { person, role: platform.role }
      : null
  }
  const sessionOf = (sessionId: string) =>
    db.supportSessions.findFirst((q) => q.where({ id: sessionId }))

  return [
    handle(supportSessionCurrent, () => {
      const personId = auth.get()
      return personId === null ? null : runningSupportOf(db, personId, now())
    }),

    handle(supportSessionStart, ({ organizationId, reason, ticketId }) =>
      write(async () => {
        const by = operator()
        if (!by) return problem("forbidden")
        const organization = db.organizations.findFirst((q) =>
          q.where({ id: organizationId })
        )
        if (!organization) return problem("not_found")
        // Someone who works in the tenant opens it with their own binding (ADR-001).
        const own = db.bindings.findMany((q) =>
          q.where({ personId: by.person.id })
        )
        if (
          own.some(
            (b) => "organizationId" in b && b.organizationId === organizationId
          )
        ) {
          return refuse("has_binding")
        }
        if (runningSupportOf(db, by.person.id, now())) {
          return refuse("support_active")
        }
        const startedAt = now()
        const session = await db.supportSessions.create({
          id: ids("sup"),
          organizationId,
          organizationName: organization.name,
          operatorId: by.person.id,
          operatorName: `${by.person.firstName} ${by.person.lastName}`,
          reason,
          access: "read",
          writeReason: null,
          ticketId: ticketId ?? null,
          startedAt: startedAt.toISOString(),
          expiresAt: new Date(
            startedAt.getTime() +
              settingsOf(db).supportSessionMinutes * minuteMs
          ).toISOString(),
          endedAt: null,
        })
        await record("support_start", organizationId, reason)
        return { session, binding: supportBindingOf(session, by.person.id) }
      })
    ),

    handle(supportSessionElevate, ({ sessionId, reason }) =>
      write(async () => {
        const by = operator()
        // Writing in a tenant is the platform owner's to open (ADR-003).
        if (by?.role !== "platform_owner") return problem("forbidden")
        const session = sessionOf(sessionId)
        if (!session) return problem("not_found")
        if (runningSupportOf(db, by.person.id, now())?.id !== session.id) {
          return refuse("support_ended")
        }
        const updated = await db.supportSessions.update(
          (q) => q.where({ id: sessionId }),
          {
            data(draft) {
              draft.access = "write"
              draft.writeReason = reason
            },
          }
        )
        await record("support_elevate", session.organizationId, reason)
        return updated ?? problem("internal")
      })
    ),

    handle(supportSessionEnd, ({ sessionId }) =>
      write(async () => {
        const session = sessionOf(sessionId)
        if (!session) return problem("not_found")
        if (session.endedAt !== null) return session
        const updated = await db.supportSessions.update(
          (q) => q.where({ id: sessionId }),
          {
            data(draft) {
              draft.endedAt = now().toISOString()
            },
          }
        )
        return updated ?? problem("internal")
      })
    ),
  ]
}
