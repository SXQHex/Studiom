import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { useNavigate, useRouter } from "@tanstack/react-router"
import {
  platformMemberInvite,
  platformMemberRemove,
  platformMemberRoleChange,
  platformTeamList,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { shellOf } from "@/components/layouts/navigation"
import { currentSessionQuery } from "@/features/bindings/api/queries"
import { callOperation } from "@/lib/api/client"

export const platformTeamQuery = queryOptions({
  queryKey: ["platformTeam"],
  queryFn: () => callOperation(platformTeamList, {}),
})

/**
 * A team change shows in the team, in the audit log and, when owners change
 * or remove their own binding, in their session and shell.
 */
function useRefreshTeam() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const navigate = useNavigate()
  return async () => {
    const [, , session] = await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["platformTeam"] }),
      queryClient.invalidateQueries({ queryKey: ["platformAudit"] }),
      // Fetched with its options: sign-in seeds the session with setQueryData.
      queryClient.fetchQuery({ ...currentSessionQuery, staleTime: 0 }),
    ])
    // Without a Platform binding the shell is no longer theirs.
    const bindings = session?.bindings ?? []
    if (!bindings.some((b) => shellOf(b) === "platform")) {
      const next = bindings[0]
      await navigate({ to: next ? `/${shellOf(next)}` : "/auth/no-access" })
      return
    }
    // The shell loader read the old session: its menus and role follow the new one.
    await router.invalidate()
  }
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
