import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { organization } from "./organization"
import { limit, limitKey } from "./plan"
import { id, money } from "./primitives"

/**
 * One organization as the Platform shell lists it: the tenant record with its plan,
 * owner and usage, so a list needs no second request per row.
 */
export const tenant = z.object({
  organization,
  planName: z.string().min(1),
  priceMonthly: money,
  limits: z.record(limitKey, limit),
  usage: z.record(limitKey, z.number().int().nonnegative()),
  owner: z.object({ id, name: z.string().min(1), email: z.email() }),
  activeCenters: z.number().int().nonnegative(),
})
export type Tenant = z.infer<typeof tenant>

export const tenantsList = defineOperation("tenants_list_v1", {
  request: z.object({
    status: organization.shape.status.optional(),
    query: z.string().optional(),
  }),
  response: listResponse(tenant),
})
