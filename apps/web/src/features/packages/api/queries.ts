import { mutationOptions, queryOptions } from "@tanstack/react-query"
import {
  packageTemplatesList,
  packagesList,
} from "@workspace/contracts/commerce"
import {
  centerPricesList,
  packageFreeze,
  packageSell,
  packageUnfreeze,
} from "@workspace/contracts/finance"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** Sold packages of a center, a person or the whole organization. */
export function packagesQuery(filter: z.input<typeof packagesList.request>) {
  return queryOptions({
    queryKey: ["packages", "list", filter],
    queryFn: () => callOperation(packagesList, filter),
  })
}

/** The organization's package templates, every version, for names and rules. */
export function packageTemplatesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["packages", "templates", organizationId],
    queryFn: () => callOperation(packageTemplatesList, { organizationId }),
  })
}

/** What a center charges for every template it sells. */
export function centerPricesQuery(centerId: string) {
  return queryOptions({
    queryKey: ["packages", "prices", centerId],
    queryFn: () => callOperation(centerPricesList, { centerId }),
  })
}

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
