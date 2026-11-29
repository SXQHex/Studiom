import type { Binding, Person } from "@workspace/contracts/person"
import {
  peopleInvite,
  peopleInviteResend,
  peopleProfile,
} from "@workspace/contracts/profile"

import { organizationUsage } from "../usage"
import { asOf } from "../rules/finance"
import { localToday } from "../seed/clock"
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
 * The documents every organization publishes, with this person's acceptance. An
 * account accepts them when it joins; an invited person has not yet. The
 * organization's own document list replaces this when its page is drawn (T32).
 */
function documentsOf(person: Person, bindings: readonly Binding[]) {
  const joined = bindings
    .filter((b) => b.status === "active")
    .map((b) => b.createdAt)
    .toSorted()[0]
  const accepted = person.accountStatus === "active" ? (joined ?? null) : null
  return [
    {
      id: "doc_membership",
      title: "Üyelik sözleşmesi",
      version: 2,
      acceptedAt: accepted,
    },
    {
      id: "doc_privacy",
      title: "KVKK aydınlatma metni",
      version: 1,
      acceptedAt: accepted,
    },
    {
      id: "doc_health",
      title: "Sağlık beyanı",
      version: 1,
      // Read before the first session; a member without sessions may not have it yet.
      acceptedAt: accepted && person.phone !== null ? accepted : null,
    },
  ]
}

export function peopleHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids
) {
  const { db, now } = context

  const invitationOf = (personId: string, organizationId: string) => {
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    const binding = db.bindings
      .findMany((q) => q.where({ personId }))
      .find((b) => b.scope === "member" && b.organizationId === organizationId)
    return person && binding ? { person, binding } : null
  }

  return [
    handle(peopleProfile, ({ organizationId, personId }) => {
      const person = db.people.findFirst((q) => q.where({ id: personId }))
      const bindings = db.bindings
        .findMany((q) => q.where({ personId }))
        .filter(
          (b) => b.scope !== "platform" && b.organizationId === organizationId
        )
      if (!person || bindings.length === 0) return problem("not_found")
      const own = { organizationId, personId }
      const centers = new Set(
        db.centers.findMany((q) => q.where({ organizationId })).map((c) => c.id)
      )
      return {
        person,
        bindings,
        // A finished freeze reads the same here as in the package list.
        packages: db.packages
          .findMany((q) => q.where(own))
          .map((p) => {
            const timeZone = lookups.centerOf(p.centerId)?.timeZone ?? "UTC"
            return asOf(p, localToday(now(), timeZone))
          }),
        bookings: db.bookings
          .findMany((q) => q.where({ personId }))
          .flatMap((booking) => {
            const session = lookups.sessionById(booking.sessionId)
            return session && centers.has(session.centerId)
              ? [{ booking, session }]
              : []
          })
          .toSorted((a, b) =>
            b.session.startsAt.localeCompare(a.session.startsAt)
          ),
        finance: {
          payments: db.payments.findMany((q) => q.where(own)),
          debts: db.debts.findMany((q) => q.where(own)),
        },
        documents: documentsOf(person, bindings),
      }
    }),

    handle(peopleInvite, ({ centerId, firstName, lastName, email }) =>
      write(async () => {
        const center = lookups.centerOf(centerId)
        if (!center) return problem("not_found")
        const { organizationId } = center
        const address = email.toLowerCase()
        const existing = db.people.findFirst((q) =>
          q.where({ email: (value) => value.toLowerCase() === address })
        )
        if (existing && invitationOf(existing.id, organizationId)) {
          return refuse("already_member")
        }
        const limit = lookups.planOf(organizationId)?.limits.activeStudents
        if (
          limit?.kind === "limited" &&
          organizationUsage(db, organizationId).activeStudents >= limit.max
        ) {
          return refuse("plan_limit")
        }
        const createdAt = now().toISOString()
        // One person is one account (ADR-001): a known e-mail gets a new binding.
        const person: Person = existing ?? {
          id: ids("per"),
          firstName,
          lastName,
          email: address,
          phone: null,
          locale: "tr",
          accountStatus: "invited",
          createdAt,
        }
        if (!existing) await db.people.create(person)
        else if (existing.accountStatus === "none") {
          await db.people.update((q) => q.where({ id: existing.id }), {
            data(draft) {
              draft.accountStatus = "invited"
            },
          })
          person.accountStatus = "invited"
        }
        const binding: Binding = {
          id: ids("bnd"),
          personId: person.id,
          status: "invited",
          createdAt,
          scope: "member",
          organizationId,
          homeCenterId: centerId,
        }
        await db.bindings.create(binding)
        return { person, binding }
      })
    ),

    handle(peopleInviteResend, ({ organizationId, personId }) => {
      const invitation = invitationOf(personId, organizationId)
      if (!invitation || invitation.binding.scope !== "member") {
        return problem("not_found")
      }
      if (invitation.binding.status !== "invited") return refuse("not_invited")
      return invitation
    }),
  ]
}
