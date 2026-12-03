import type { Binding, Person } from "@workspace/contracts/person"
import {
  centerMembersList,
  peopleInvite,
  peopleInviteResend,
  peopleProfile,
  type CenterMember,
  type MemberCredit,
} from "@workspace/contracts/profile"

import { organizationUsage } from "../usage"
import { isActive } from "../rules/booking"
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

/** "ad.soyad@…" read as "Ad Soyad", as the target names an invited member (`memberAdd`). */
export function nameFromEmail(email: string) {
  const words = (email.split("@")[0] ?? "")
    .split(/[._-]+/)
    .filter((w) => w !== "")
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1))
  return {
    firstName: words[0] ?? email,
    lastName: words.slice(1).join(" "),
  }
}

/** The last day a package can be used: it runs until before `expiresOn`. */
function lastDayOf(expiresOn: string) {
  const day = new Date(`${expiresOn}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

/** A package that still runs makes the member active (target `on`). */
const running = (status: string) => status === "active" || status === "frozen"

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

    handle(centerMembersList, ({ centerId, query, status }) => {
      const center = lookups.centerOf(centerId)
      if (!center) return problem("not_found")
      const { organizationId } = center
      const start = now().toISOString()
      const needle = query?.trim().toLocaleLowerCase("tr") ?? ""
      const eventCenters = new Map(
        db.events
          .findMany((q) => q.where({ centerId }))
          .map((e) => [e.id, e.centerId])
      )
      const members = db.bindings
        .findMany((q) => q.where({ organizationId }))
        .filter((b) => b.scope === "member" && b.homeCenterId === centerId)
        .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      const rows = members.flatMap((binding): CenterMember[] => {
        const person = db.people.findFirst((q) =>
          q.where({ id: binding.personId })
        )
        if (!person) return []
        const held = lookups
          .packagesOf(person.id, organizationId)
          .toSorted((a, b) =>
            b.package.expiresOn.localeCompare(a.package.expiresOn)
          )
        const current =
          held.find((h) => running(h.package.status)) ?? held[0] ?? null
        const credit: MemberCredit =
          current === null
            ? { kind: "none" }
            : current.package.creditsTotal === null
              ? {
                  kind: "period",
                  until: lastDayOf(current.package.expiresOn),
                  ended: !running(current.package.status),
                }
              : {
                  kind: "count",
                  left: Math.max(
                    0,
                    current.package.creditsTotal - current.package.creditsUsed
                  ),
                  total: current.package.creditsTotal,
                }
        const next =
          db.bookings
            .findMany((q) => q.where({ personId: person.id }))
            .filter(isActive)
            .flatMap((b) => {
              const session = lookups.sessionById(b.sessionId)
              return session &&
                session.centerId === centerId &&
                session.startsAt >= start
                ? [session.startsAt]
                : []
            })
            .toSorted()[0] ?? null
        const owed =
          db.debts
            .findMany((q) =>
              q.where({ personId: person.id, organizationId, status: "open" })
            )
            .reduce((sum, d) => sum + d.amount.amountMinor, 0) +
          // An owed event fee is open debt too, as the target's Finans bridge writes it.
          db.eventRegistrations
            .findMany((q) =>
              q.where({ personId: person.id, status: "active", payment: "due" })
            )
            .filter((r) => eventCenters.get(r.eventId) === centerId)
            .reduce((sum, r) => sum + (r.amount?.amountMinor ?? 0), 0)
        return [
          {
            id: person.id,
            name: `${person.firstName} ${person.lastName}`.trim(),
            email: person.email,
            active: current !== null && running(current.package.status),
            packageName: current?.template.name ?? null,
            credit,
            next,
            debt:
              owed > 0
                ? { amountMinor: owed, currency: center.currency }
                : null,
          },
        ]
      })
      const items = rows
        .filter(
          (r) => status === undefined || r.active === (status === "active")
        )
        .filter((r) => r.name.toLocaleLowerCase("tr").includes(needle))
      const limit = lookups.planOf(organizationId)?.limits.activeStudents
      return {
        items,
        total: items.length,
        activeCount: organizationUsage(db, organizationId).activeStudents,
        limit: limit?.kind === "limited" ? limit.max : null,
        // A name the center's members carry more than once is one suggestion.
        mergeSuggestions: new Set(
          rows
            .map((r) => r.name.toLocaleLowerCase("tr"))
            .filter((name, index, names) => names.indexOf(name) !== index)
        ).size,
      }
    }),

    handle(peopleInvite, ({ centerId, email, activate }) =>
      write(async () => {
        const center = lookups.centerOf(centerId)
        if (!center) return problem("not_found")
        const { organizationId } = center
        const address = email.toLowerCase()
        const existing = db.people.findFirst((q) =>
          q.where({ email: (value) => value?.toLowerCase() === address })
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
          ...nameFromEmail(address),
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
          activateOnAccept: activate,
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
