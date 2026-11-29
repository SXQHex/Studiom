import type { Tenant } from "@workspace/contracts/platform"
import type { Organization } from "@workspace/contracts/organization"

import { organizationUsage } from "../usage"
import type { Lookups } from "./lookups"
import type { MockContext } from "./respond"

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
