import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import type { Organization } from "@workspace/contracts/organization"
import {
  organizationCreate,
  organizationResume,
  organizationSuspend,
  ownerInviteResend,
  setupRequestsList,
  tenantGet,
  tenantNoteAdd,
  tenantsList,
  type Tenant,
} from "@workspace/contracts/platform"

import type { z } from "zod"

import { ApiRequestError, callOperation } from "@/lib/api/client"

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

/** One organization with its centers and the platform team's notes. */
export function tenantQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["tenant", organizationId],
    queryFn: () => callOperation(tenantGet, { organizationId }),
    // A wrong address stays wrong; only failures that may pass are retried.
    retry: (failures, error) =>
      !(error instanceof ApiRequestError && error.code === "not_found") &&
      failures < 3,
  })
}

/** Adds a note and reloads the organization, so the note shows on top. */
export function useAddTenantNote(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: string) =>
      callOperation(tenantNoteAdd, { organizationId, body }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["tenant", organizationId] }),
  })
}

/** Opens an organization and invites its owner; the lists reload. */
export function useCreateOrganization() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: z.input<typeof organizationCreate.request>) =>
      callOperation(organizationCreate, input),
    onSuccess: () =>
      Promise.all(
        ["tenants", "setupRequests", "subscriptions"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  })
}

/** People who signed up and wait for their organization, oldest first. */
export const setupRequestsQuery = queryOptions({
  queryKey: ["setupRequests"],
  queryFn: () => callOperation(setupRequestsList, {}),
})

/** A change of status shows in every tenant list and in the detail. */
function useRefreshTenants() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      ["tenants", "tenant"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    )
}

export function useSuspendOrganization(organizationId: string) {
  const refresh = useRefreshTenants()
  return useMutation({
    mutationFn: (reason: string) =>
      callOperation(organizationSuspend, { organizationId, reason }),
    onSuccess: refresh,
  })
}

export function useResumeOrganization(organizationId: string) {
  const refresh = useRefreshTenants()
  return useMutation({
    mutationFn: () => callOperation(organizationResume, { organizationId }),
    onSuccess: refresh,
  })
}

export function useResendInvite(organizationId: string) {
  return useMutation({
    mutationFn: () => callOperation(ownerInviteResend, { organizationId }),
  })
}
