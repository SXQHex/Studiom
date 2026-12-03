import type { Binding, Person } from "@workspace/contracts/person"
import {
  platformMemberInvite,
  platformMemberRemove,
  platformMemberRoleChange,
  platformTeamList,
  type PlatformMember,
} from "@workspace/contracts/platform"

import { accountEmail } from "../account"
import { createPlatformAudit } from "./platform-audit"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

type PlatformBinding = Extract<Binding, { scope: "platform" }>

/** The platform binding in a stored record, or nothing for another scope. */
function platformOf(binding: Binding): PlatformBinding[] {
  return binding.scope === "platform"
    ? [
        {
          id: binding.id,
          personId: binding.personId,
          status: binding.status,
          createdAt: binding.createdAt,
          scope: binding.scope,
          role: binding.role,
        },
      ]
    : []
}

/** Platform › Sistem › Platform ekibi: everyone reads it, only the owner changes it (ADR-003). */
export function teamHandlers(
  context: MockContext,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now } = context
  const record = createPlatformAudit(context, ids)
  const team = () => db.bindings.findMany().flatMap(platformOf)
  const isOwner = () => {
    const personId = auth.get()
    return team().some(
      (b) =>
        b.personId === personId &&
        b.status === "active" &&
        b.role === "platform_owner"
    )
  }
  const memberOf = (binding: PlatformBinding): PlatformMember | null => {
    const person = db.people.findFirst((q) => q.where({ id: binding.personId }))
    if (!person) return null
    return {
      bindingId: binding.id,
      personId: person.id,
      name: `${person.firstName} ${person.lastName}`,
      email: accountEmail(person),
      role: binding.role,
      status: binding.status,
      since: binding.createdAt,
    }
  }
  // The last active owner stays: someone has to manage the team.
  const lastOwner = (binding: PlatformBinding) =>
    binding.role === "platform_owner" &&
    binding.status === "active" &&
    !team().some(
      (b) =>
        b.id !== binding.id &&
        b.role === "platform_owner" &&
        b.status === "active"
    )
  const bindingOf = (bindingId: string) =>
    team().find((b) => b.id === bindingId)

  return [
    handle(platformTeamList, () => {
      const items = team()
        .map(memberOf)
        .filter((m): m is PlatformMember => m !== null)
        .toSorted((a, b) => a.since.localeCompare(b.since))
      return { items, total: items.length }
    }),

    handle(platformMemberInvite, ({ firstName, lastName, email, role }) =>
      write(async () => {
        if (!isOwner()) return problem("forbidden")
        const address = email.toLowerCase()
        const createdAt = now().toISOString()
        // One person is one account (ADR-001): a known e-mail gets the binding.
        const existing = db.people.findFirst((q) =>
          q.where({ email: (value) => value?.toLowerCase() === address })
        )
        if (existing && team().some((b) => b.personId === existing.id)) {
          return refuse("already_member")
        }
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
        const binding: PlatformBinding = {
          id: ids("bnd"),
          personId: person.id,
          status: person.accountStatus === "active" ? "active" : "invited",
          createdAt,
          scope: "platform",
          role,
        }
        await db.bindings.create(binding)
        await record("team_invite", null, `${address} (${role})`)
        return memberOf(binding) ?? problem("internal")
      })
    ),

    handle(platformMemberRoleChange, ({ bindingId, role }) =>
      write(async () => {
        if (!isOwner()) return problem("forbidden")
        const binding = bindingOf(bindingId)
        if (!binding) return problem("not_found")
        if (binding.role === role)
          return memberOf(binding) ?? problem("internal")
        if (lastOwner(binding)) return refuse("last_owner")
        const updated = await db.bindings.update(
          (q) => q.where({ id: bindingId }),
          {
            data(draft) {
              if (draft.scope === "platform") draft.role = role
            },
          }
        )
        const member = updated
          ? (platformOf(updated).map(memberOf).at(0) ?? null)
          : null
        if (!member) return problem("internal")
        await record("team_role_change", null, `${member.email} (${role})`)
        return member
      })
    ),

    handle(platformMemberRemove, ({ bindingId }) =>
      write(async () => {
        if (!isOwner()) return problem("forbidden")
        const binding = bindingOf(bindingId)
        if (!binding) return problem("not_found")
        if (lastOwner(binding)) return refuse("last_owner")
        const member = memberOf(binding)
        db.bindings.delete((q) => q.where({ id: bindingId }))
        await record("team_remove", null, member?.email ?? null)
        return { bindingId }
      })
    ),
  ]
}
