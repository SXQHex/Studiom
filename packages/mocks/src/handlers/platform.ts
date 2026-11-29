import type { Binding, Person } from "@workspace/contracts/person"
import {
  organizationCreate,
  tenantGet,
  tenantNoteAdd,
  type Tenant,
} from "@workspace/contracts/platform"
import type { Organization } from "@workspace/contracts/organization"

import { organizationUsage } from "../usage"
import type { Lookups } from "./lookups"
import {
  handle,
  problem,
  refuse,
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

/** Length of a new organization's trial; a platform setting later (T47). */
const trialDays = 14
const dayMs = 86_400_000

/** Reads of the Platform shell. Who may read them is the backend's to check (ADR-024). */
function createTenantOf(context: MockContext, lookups: Lookups) {
  const { db } = context
  return (organization: Organization): Tenant | null => {
    const plan = lookups.planOf(organization.id)
    const owner = db.people.findFirst((q) =>
      q.where({ id: organization.ownerPersonId })
    )
    if (!plan || !owner) return null
    return {
      organization,
      planName: plan.name,
      priceMonthly: plan.priceMonthly,
      limits: plan.limits,
      usage: organizationUsage(db, organization.id),
      owner: {
        id: owner.id,
        name: `${owner.firstName} ${owner.lastName}`,
        email: owner.email,
        status: db.bindings
          .findMany((q) =>
            q.where({ personId: owner.id, organizationId: organization.id })
          )
          .some((b) => b.scope === "organization" && b.status === "active")
          ? "active"
          : "invited",
      },
      activeCenters: db.centers.findMany((q) =>
        q.where({ organizationId: organization.id, status: "active" })
      ).length,
    }
  }
}

/** Tenants by name, narrowed by status and a search over name, slug and owner. */
export function listTenants(
  context: MockContext,
  lookups: Lookups,
  input: {
    status?: Organization["status"] | undefined
    query?: string | undefined
  }
): Tenant[] {
  const tenantOf = createTenantOf(context, lookups)
  const needle = input.query?.trim().toLocaleLowerCase("tr") ?? ""
  return context.db.organizations
    .findMany(undefined, { orderBy: { name: "asc" } })
    .filter((o) => input.status === undefined || o.status === input.status)
    .flatMap((o) => {
      const tenant = tenantOf(o)
      return tenant ? [tenant] : []
    })
    .filter((t) =>
      `${t.organization.name} ${t.organization.slug} ${t.owner.name} ${t.owner.email}`
        .toLocaleLowerCase("tr")
        .includes(needle)
    )
}

export function platformHandlers(
  context: MockContext,
  lookups: Lookups,
  write: WriteQueue,
  ids: Ids
) {
  const { db, auth, now } = context
  const tenantOf = createTenantOf(context, lookups)
  const organizationOf = (organizationId: string) =>
    db.organizations.findFirst((q) => q.where({ id: organizationId }))

  return [
    handle(tenantGet, ({ organizationId }) => {
      const organization = organizationOf(organizationId)
      const tenant = organization ? tenantOf(organization) : null
      if (!tenant) return problem("not_found")
      const members = db.bindings.findMany((q) =>
        q.where({ organizationId, status: "active" })
      )
      const centers = db.centers
        .findMany((q) => q.where({ organizationId }), {
          orderBy: { name: "asc" },
        })
        .map((center) =>
          Object.assign({}, center, {
            rooms: db.rooms.findMany((q) =>
              q.where({ centerId: center.id, status: "active" })
            ).length,
            activeMembers: members.filter(
              (b) => b.scope === "member" && b.homeCenterId === center.id
            ).length,
          })
        )
      const notes = db.tenantNotes.findMany(
        (q) => q.where({ organizationId }),
        {
          orderBy: { createdAt: "desc" },
        }
      )
      return { tenant, centers, notes }
    }),

    handle(organizationCreate, ({ name, slug, planId, start, owner }) =>
      write(async () => {
        if (db.organizations.findFirst((q) => q.where({ slug }))) {
          return refuse("slug_taken")
        }
        // New organizations take the plan's latest version (ADR-010).
        const plan = db.plans
          .findMany((q) => q.where({ id: planId }), {
            orderBy: { version: "desc" },
          })
          .at(0)
        if (!plan) return problem("not_found")
        const createdAt = now().toISOString()
        const address = owner.email.toLowerCase()
        // One person is one account (ADR-001): a known e-mail gets a new binding.
        const existing = db.people.findFirst((q) =>
          q.where({ email: (value) => value.toLowerCase() === address })
        )
        const person: Person = existing ?? {
          id: ids("per"),
          firstName: owner.firstName,
          lastName: owner.lastName,
          email: address,
          phone: null,
          locale: "tr",
          accountStatus: "invited",
          createdAt,
        }
        if (!existing) await db.people.create(person)
        const organization = await db.organizations.create({
          id: ids("org"),
          slug,
          name,
          planId,
          planVersion: plan.version,
          status: start,
          trialEndsAt:
            start === "trial"
              ? new Date(now().getTime() + trialDays * dayMs).toISOString()
              : null,
          ownerPersonId: person.id,
          setupCompleted: false,
          createdAt,
        })
        const binding: Binding = {
          id: ids("bnd"),
          personId: person.id,
          status: "invited",
          createdAt,
          scope: "organization",
          organizationId: organization.id,
          role: "owner",
        }
        await db.bindings.create(binding)
        await db.subscriptions.create({
          organizationId: organization.id,
          planId,
          planVersion: plan.version,
          cycle: "monthly",
          status: start === "trial" ? "trialing" : "active",
          price: plan.priceMonthly,
          startedAt: createdAt,
          periodEndsAt:
            organization.trialEndsAt ??
            new Date(now().getTime() + 30 * dayMs).toISOString(),
        })
        return tenantOf(organization) ?? problem("internal")
      })
    ),

    handle(tenantNoteAdd, ({ organizationId, body }) =>
      write(async () => {
        const authorId = auth.get()
        const author = authorId
          ? db.people.findFirst((q) => q.where({ id: authorId }))
          : undefined
        if (!author) return problem("forbidden")
        if (!organizationOf(organizationId)) return problem("not_found")
        return db.tenantNotes.create({
          id: ids("note"),
          organizationId,
          authorName: `${author.firstName} ${author.lastName}`,
          body,
          createdAt: now().toISOString(),
        })
      })
    ),
  ]
}
