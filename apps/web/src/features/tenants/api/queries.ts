import { keepPreviousData, queryOptions } from "@tanstack/react-query"
import type { Organization } from "@workspace/contracts/organization"
import { tenantsList, type Tenant } from "@workspace/contracts/platform"

import { callOperation } from "@/lib/api/client"

export type TenantStatus = Organization["status"]

/** Organizations of the platform, optionally one status and a search text. */
export function tenantsQuery(status?: TenantStatus, query = "") {
  return queryOptions({
    queryKey: ["tenants", status ?? "all", query],
    queryFn: () =>
      callOperation(tenantsList, {
        ...(status === undefined ? {} : { status }),
        ...(query === "" ? {} : { query }),
      }),
    // A new search keeps the last rows on screen until the answer arrives.
    placeholderData: keepPreviousData,
  })
}

/** Trials whose end is nearest first; tenants without a trial end go last. */
export function byTrialEnd(tenants: readonly Tenant[]): Tenant[] {
  return tenants.toSorted((a, b) => trialEnd(a) - trialEnd(b))
}

function trialEnd(tenant: Tenant) {
  const end = tenant.organization.trialEndsAt
  return end === null ? Number.POSITIVE_INFINITY : Date.parse(end)
}
