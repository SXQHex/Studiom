import { queryOptions } from "@tanstack/react-query"
import { capabilitiesGet, plansList } from "@workspace/contracts/plan"

import { callOperation } from "@/lib/api/client"

/** Plan and usage of one organization: the single capability registry (ADR-010). */
export function capabilitiesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["capabilities", organizationId],
    queryFn: () => callOperation(capabilitiesGet, { organizationId }),
  })
}

/** Every plan version the platform offers. */
export const plansQuery = queryOptions({
  queryKey: ["plans"],
  queryFn: () => callOperation(plansList, {}),
})
