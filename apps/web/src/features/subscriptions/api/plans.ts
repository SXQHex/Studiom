import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  limitKeys,
  planFeatures,
  type Limit,
  type LimitKey,
  type Plan,
  type PlanFeature,
  type PlanId,
} from "@workspace/contracts/plan"
import {
  planReleasesList,
  planVersionPublish,
  type Tenant,
} from "@workspace/contracts/platform"
import type { Money } from "@workspace/contracts/primitives"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export const planIds = [
  "starter",
  "pro",
  "business",
] as const satisfies readonly PlanId[]

/** Who published each plan version, newest first. */
export const planReleasesQuery = queryOptions({
  queryKey: ["planReleases"],
  queryFn: () => callOperation(planReleasesList, {}),
})

export function usePublishPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: z.input<typeof planVersionPublish.request>) =>
      callOperation(planVersionPublish, input),
    // A stale_version refusal means someone published first: reload too, so
    // reopening the plan starts from the latest version.
    onSettled: () =>
      Promise.all(
        ["plans", "planReleases"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  })
}

/** Every plan once, by its latest version, in the order the plans go up. */
export function latestPlans(plans: readonly Plan[]): Plan[] {
  return planIds.flatMap(
    (id) =>
      plans
        .filter((p) => p.id === id)
        .toSorted((a, b) => b.version - a.version)
        .at(0) ?? []
  )
}

/** The commercial terms an edit changes; the name and the id stay. */
export type PlanTerms = Pick<
  Plan,
  "limits" | "features" | "priceMonthly" | "priceYearly"
>

export type PlanChange =
  | { kind: "price"; cycle: "monthly" | "yearly"; from: Money; to: Money }
  | { kind: "limit"; key: LimitKey; from: Limit; to: Limit }
  | { kind: "feature"; feature: PlanFeature; added: boolean }

function sameLimit(a: Limit, b: Limit) {
  if (a.kind === "unlimited" || b.kind === "unlimited") return a.kind === b.kind
  return a.max === b.max
}

/** What a new version changes, in the order the edit form shows it. */
export function planChanges(before: PlanTerms, after: PlanTerms): PlanChange[] {
  const prices: PlanChange[] = (
    [
      ["monthly", before.priceMonthly, after.priceMonthly],
      ["yearly", before.priceYearly, after.priceYearly],
    ] as const
  ).flatMap(([cycle, from, to]) =>
    from.amountMinor === to.amountMinor
      ? []
      : [{ kind: "price" as const, cycle, from, to }]
  )
  const limits: PlanChange[] = limitKeys.flatMap((key) => {
    const from = before.limits[key]
    const to = after.limits[key]
    return sameLimit(from, to)
      ? []
      : [{ kind: "limit" as const, key, from, to }]
  })
  const features: PlanChange[] = planFeatures.flatMap((feature) => {
    const had = before.features.includes(feature)
    const has = after.features.includes(feature)
    return had === has
      ? []
      : [{ kind: "feature" as const, feature, added: has }]
  })
  return [...prices, ...limits, ...features]
}

export interface OverLimit {
  tenant: Tenant
  key: LimitKey
  used: number
  max: number
}

/**
 * Organizations on the plan whose usage the new limits no longer cover, at their
 * renewal. Only shown; the backend decides what happens then (ADR-024).
 */
export function overNewLimits(
  tenants: readonly Tenant[],
  planId: PlanId,
  limits: Plan["limits"]
): OverLimit[] {
  return tenants
    .filter((tenant) => tenant.organization.planId === planId)
    .flatMap((tenant) =>
      limitKeys.flatMap((key) => {
        const limit = limits[key]
        const used = tenant.usage[key]
        return limit.kind === "limited" && used > limit.max
          ? [{ tenant, key, used, max: limit.max }]
          : []
      })
    )
}
