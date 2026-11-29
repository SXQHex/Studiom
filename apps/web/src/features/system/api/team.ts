import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  platformMemberInvite,
  platformMemberRemove,
  platformMemberRoleChange,
  platformTeamList,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { currentSessionQuery } from "@/features/bindings/api/queries"
import { callOperation } from "@/lib/api/client"

export const platformTeamQuery = queryOptions({
  queryKey: ["platformTeam"],
  queryFn: () => callOperation(platformTeamList, {}),
})

/**
 * A team change shows in the team, in the audit log and, when owners change
 * their own role, in their session.
 */
function useRefreshTeam() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["platformTeam"] }),
      queryClient.invalidateQueries({ queryKey: ["platformAudit"] }),
      // Fetched with its options: sign-in seeds the session with setQueryData.
      queryClient.fetchQuery({ ...currentSessionQuery, staleTime: 0 }),
    ])
}

export function useInviteMember() {
  const refresh = useRefreshTeam()
  return useMutation({
    mutationFn: (input: z.input<typeof platformMemberInvite.request>) =>
      callOperation(platformMemberInvite, input),
    onSuccess: refresh,
  })
}

export function useChangeMemberRole() {
  const refresh = useRefreshTeam()
  return useMutation({
    mutationFn: (input: z.input<typeof platformMemberRoleChange.request>) =>
      callOperation(platformMemberRoleChange, input),
    onSuccess: refresh,
  })
}

export function useRemoveMember() {
  const refresh = useRefreshTeam()
  return useMutation({
    mutationFn: (bindingId: string) =>
      callOperation(platformMemberRemove, { bindingId }),
    onSuccess: refresh,
  })
}
