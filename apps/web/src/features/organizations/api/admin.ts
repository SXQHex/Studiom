import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"
import type { Operation } from "@workspace/contracts/operation"
import {
  applicationClose,
  applicationRoute,
  applicationsList,
  assignmentRequestDecide,
  billingProfileSave,
  centerCreate,
  centerManagerAssign,
  centerRowsList,
  centerStatusSet,
  orgManagerInvite,
  organizationBillingGet,
  organizationClose,
  organizationOverviewGet,
  organizationProfileGet,
  organizationProfileSave,
  organizationReopen,
  organizationTeamGet,
  ownershipGet,
  ownershipTransferCancel,
  ownershipTransferStart,
  securitySettingsGet,
  securitySettingsSave,
  setupComplete,
  teamMemberRemove,
} from "@workspace/contracts/organization-admin"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

const key = (organizationId: string, part: string) => [
  "organizationAdmin",
  organizationId,
  part,
]

export function overviewQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "overview"),
    queryFn: () => callOperation(organizationOverviewGet, { organizationId }),
  })
}

export function profileQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "profile"),
    queryFn: () => callOperation(organizationProfileGet, { organizationId }),
  })
}

export function centerRowsQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "centers"),
    queryFn: () => callOperation(centerRowsList, { organizationId }),
  })
}

export function teamQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "team"),
    queryFn: () => callOperation(organizationTeamGet, { organizationId }),
  })
}

export function securityQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "security"),
    queryFn: () => callOperation(securitySettingsGet, { organizationId }),
  })
}

export function billingQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "billing"),
    queryFn: () => callOperation(organizationBillingGet, { organizationId }),
  })
}

export function ownershipQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "ownership"),
    queryFn: () => callOperation(ownershipGet, { organizationId }),
  })
}

export function applicationsQuery(organizationId: string) {
  return queryOptions({
    queryKey: key(organizationId, "applications"),
    queryFn: () => callOperation(applicationsList, { organizationId }),
  })
}

/**
 * An organization change: its pages are read again. Centers and team also
 * change the shell (switcher, plan usage, the person's own bindings), so the
 * shell loader runs again for them.
 */
function useAdminMutation<
  Request extends z.ZodType,
  Response extends z.ZodType,
>(op: Operation<Request, Response>, options: { shell?: boolean } = {}) {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: z.input<Request>) => callOperation(op, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["organizationAdmin"] })
      if (options.shell) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["capabilities"] }),
          queryClient.invalidateQueries({ queryKey: ["centers"] }),
          queryClient.invalidateQueries({ queryKey: ["organizations"] }),
          queryClient.invalidateQueries({ queryKey: ["session"] }),
        ])
        await router.invalidate()
      }
    },
  })
}

export const useCompleteSetup = () =>
  useAdminMutation(setupComplete, { shell: true })
export const useSaveProfile = () => useAdminMutation(organizationProfileSave)
export const useCreateCenter = () =>
  useAdminMutation(centerCreate, { shell: true })
export const useSetCenterStatus = () =>
  useAdminMutation(centerStatusSet, { shell: true })
export const useInviteOrgManager = () => useAdminMutation(orgManagerInvite)
export const useAssignCenterManager = () =>
  useAdminMutation(centerManagerAssign, { shell: true })
export const useRemoveTeamMember = () =>
  useAdminMutation(teamMemberRemove, { shell: true })
export const useDecideRequest = () =>
  useAdminMutation(assignmentRequestDecide, { shell: true })
export const useSaveSecurity = () => useAdminMutation(securitySettingsSave)
export const useSaveBillingProfile = () => useAdminMutation(billingProfileSave)
export const useStartTransfer = () => useAdminMutation(ownershipTransferStart)
export const useCancelTransfer = () => useAdminMutation(ownershipTransferCancel)
export const useCloseOrganization = () => useAdminMutation(organizationClose)
export const useReopenOrganization = () => useAdminMutation(organizationReopen)
export const useRouteApplication = () => useAdminMutation(applicationRoute)
export const useCloseApplication = () => useAdminMutation(applicationClose)
