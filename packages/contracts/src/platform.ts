import { z } from "zod"

import { defineOperation, listResponse } from "./operation"
import { center, organization } from "./organization"
import { limit, limitKey, planId } from "./plan"
import { id, money, utcDateTime } from "./primitives"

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
  owner: z.object({
    id,
    name: z.string().min(1),
    email: z.email(),
    /** "invited" until the owner accepts the invitation of a new organization. */
    status: z.enum(["active", "invited"]),
  }),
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

/** A platform team note on an organization, for the next person who calls it. */
export const tenantNote = z.object({
  id,
  organizationId: id,
  authorName: z.string().min(1),
  body: z.string().trim().min(1).max(1000),
  createdAt: utcDateTime,
})
export type TenantNote = z.infer<typeof tenantNote>

/** One center of a tenant with the counts the platform reads. */
export const tenantCenter = center.extend({
  rooms: z.number().int().nonnegative(),
  activeMembers: z.number().int().nonnegative(),
})
export type TenantCenter = z.infer<typeof tenantCenter>

export const tenantGet = defineOperation("tenant_get_v1", {
  request: z.object({ organizationId: id }),
  response: z.object({
    tenant,
    centers: z.array(tenantCenter),
    notes: z.array(tenantNote),
  }),
})
export type TenantDetail = z.infer<typeof tenantGet.response>

export const tenantNoteAdd = defineOperation("tenant_note_add_v1", {
  request: z.object({ organizationId: id, body: tenantNote.shape.body }),
  response: tenantNote,
})

/**
 * Opens an organization and invites its owner (ADR-022: the platform opens
 * organizations). The owner sets up centers after accepting.
 */
export const organizationCreate = defineOperation("organization_create_v1", {
  request: z.object({
    name: z.string().trim().min(1),
    slug: organization.shape.slug,
    planId,
    start: z.enum(["trial", "active"]),
    owner: z.object({
      firstName: z.string().trim().min(1),
      lastName: z.string().trim().min(1),
      email: z.email(),
    }),
  }),
  response: tenant,
})
