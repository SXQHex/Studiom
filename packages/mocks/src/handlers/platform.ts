import {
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
  type Ids,
  type MockContext,
  type WriteQueue,
} from "./respond"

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
