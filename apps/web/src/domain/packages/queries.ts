import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { packagesList } from "@workspace/contracts/commerce"
import {
  centerPriceSet,
  centerPricesList,
  packageAdjustCredits,
  packageChange,
  packageChangePreview,
  packageFreeze,
  packageSell,
  packageUnfreeze,
} from "@workspace/contracts/finance"
import type { z } from "zod"

import { callOperation } from "@/api/client"

/** Sold packages of a center, a person or the whole organization. */
export function packagesQuery(filter: z.input<typeof packagesList.request>) {
  return queryOptions({
    queryKey: ["packages", "list", filter],
    queryFn: () => callOperation(packagesList, filter),
  })
}

/** What a center charges for every template it sells. */
export function centerPricesQuery(centerId: string) {
  return queryOptions({
    queryKey: ["packages", "prices", centerId],
    queryFn: () => callOperation(centerPricesList, { centerId }),
  })
}

// Package actions move money, credits and bookings, so success refreshes everything.
export const setPriceMutation = mutationOptions({
  mutationFn: (input: z.input<typeof centerPriceSet.request>) =>
    callOperation(centerPriceSet, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const sellMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageSell.request>) =>
    callOperation(packageSell, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const freezeMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageFreeze.request>) =>
    callOperation(packageFreeze, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const unfreezeMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageUnfreeze.request>) =>
    callOperation(packageUnfreeze, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const adjustCreditsMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageAdjustCredits.request>) =>
    callOperation(packageAdjustCredits, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** What changing a package would cost; asked before it is confirmed. */
export function changePreviewQuery(
  input: z.input<typeof packageChangePreview.request>
) {
  return queryOptions({
    queryKey: ["packages", "change-preview", input],
    queryFn: () => callOperation(packageChangePreview, input),
  })
}

export const changePackageMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageChange.request>) =>
    callOperation(packageChange, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})
