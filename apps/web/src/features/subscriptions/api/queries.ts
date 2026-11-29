import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  subscriptionGraceGrant,
  subscriptionPlanChange,
  subscriptionsList,
  subscriptionTrialExtend,
  type Subscription,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export type SubscriptionStatus = Subscription["status"]

export function subscriptionsQuery(status?: SubscriptionStatus) {
  return queryOptions({
    queryKey: ["subscriptions", status ?? "all"],
    queryFn: () =>
      callOperation(subscriptionsList, status === undefined ? {} : { status }),
  })
}

/** A subscription change also changes the tenant lists and what the plan lets the organization do. */
function useRefreshAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      ["subscriptions", "tenants", "tenant", "capabilities"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    )
}

export function useChangePlan() {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: (input: z.input<typeof subscriptionPlanChange.request>) =>
      callOperation(subscriptionPlanChange, input),
    onSuccess: refresh,
  })
}

export function useExtendTrial() {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: (input: z.input<typeof subscriptionTrialExtend.request>) =>
      callOperation(subscriptionTrialExtend, input),
    onSuccess: refresh,
  })
}

export function useGrantGrace() {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: (input: z.input<typeof subscriptionGraceGrant.request>) =>
      callOperation(subscriptionGraceGrant, input),
    onSuccess: refresh,
  })
}
