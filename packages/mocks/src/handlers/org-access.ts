import type { Person } from "@workspace/contracts/person"

import { seedOrganizationAdmin } from "../seed/organization-admin"
import { problem, refuse, type MockContext } from "./respond"
import { runningSupportOf } from "./support"

type OrganizationRole = "owner" | "org_manager"

export interface OrganizationActor {
  person: Person
  name: string
  role: OrganizationRole
}

/**
 * Who acts on an organization's Yönetim › Organizasyon pages (ADR-003). A
 * running support session acts as the owner, read-only unless the platform
 * owner granted writing (ADR-001). The real backend checks this itself (ADR-024).
 */
export function createOrganizationAccess(context: MockContext) {
  const { db, auth } = context

  function actorOf(organizationId: string): OrganizationActor | null {
    const personId = auth.get()
    if (personId === null) return null
    const person = db.people.findFirst((q) => q.where({ id: personId }))
    if (!person) return null
    const name = `${person.firstName} ${person.lastName}`
    const support = runningSupportOf(db, personId, context.now())
    if (support?.organizationId === organizationId) {
      return { person, name, role: "owner" }
    }
    const binding = db.bindings
      .findMany((q) => q.where({ personId, organizationId, status: "active" }))
      .find((b) => b.scope === "organization")
    if (binding?.scope !== "organization") return null
    return { person, name, role: binding.role }
  }

  /** The reader, or the response that refuses them. */
  function reader(organizationId: string): OrganizationActor | Response {
    return actorOf(organizationId) ?? problem("forbidden")
  }

  /** The writer, or the response that refuses them; `owner` limits it to the owner. */
  function writer(
    organizationId: string,
    need: "manager" | "owner" = "manager"
  ): OrganizationActor | Response {
    const actor = actorOf(organizationId)
    if (!actor) return problem("forbidden")
    const personId = actor.person.id
    const support = runningSupportOf(db, personId, context.now())
    if (support?.organizationId === organizationId && support.access === "read")
      return refuse("support_read_only")
    if (need === "owner" && actor.role !== "owner") return problem("forbidden")
    return actor
  }

  return { actorOf, reader, writer }
}
export type OrganizationAccess = ReturnType<typeof createOrganizationAccess>

/**
 * Creates the Yönetim › Organizasyon records of an organization the platform
 * opened during the session, with the same defaults the seed gives.
 */
export async function ensureOrganizationRecords(
  context: MockContext,
  organizationId: string
) {
  const { db } = context
  if (db.profiles.findFirst((q) => q.where({ organizationId }))) return
  const organization = db.organizations.findFirst((q) =>
    q.where({ id: organizationId })
  )
  if (!organization) return
  const records = seedOrganizationAdmin({
    now: context.now(),
    organizations: [organization],
    centerIds: (id) =>
      db.centers
        .findMany((q) => q.where({ organizationId: id }))
        .map((c) => c.id),
    members: () => 0,
  })
  await Promise.all([
    ...records.workSchedules.map((r) => db.workSchedules.create(r)),
    ...records.messageTemplates.map((r) => db.messageTemplates.create(r)),
    ...records.reminderSettings.map((r) => db.reminderSettings.create(r)),
    ...records.policies.map((r) => db.policies.create(r)),
    ...records.profiles.map((r) => db.profiles.create(r)),
    ...records.securitySettings.map((r) => db.securitySettings.create(r)),
    ...records.billingProfiles.map((r) => db.billingProfiles.create(r)),
    ...records.ownership.map((r) => db.ownership.create(r)),
  ])
}
