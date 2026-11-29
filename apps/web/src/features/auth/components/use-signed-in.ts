import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { CurrentSession } from "@workspace/contracts/person"

import { shellOf } from "@/components/layouts/navigation"
import {
  lastUsedBinding,
  rememberBinding,
} from "@/features/bindings/api/last-binding"
import { currentSessionQuery } from "@/features/bindings/api/queries"

/**
 * Opens the shell of the person who just signed in. With the token of an invitation,
 * it goes back to that invitation instead, which the account then accepts (ADR-028).
 */
export function useSignedIn(defaultInvite = "") {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return async (session: CurrentSession, invite = defaultInvite) => {
    // Nothing of the previous person may stay cached.
    queryClient.removeQueries()
    queryClient.setQueryData(currentSessionQuery.queryKey, session)
    if (invite !== "") {
      await navigate({ to: "/auth/invite", search: { token: invite } })
      return
    }
    const binding =
      lastUsedBinding(session.bindings) ?? session.bindings[0] ?? null
    if (binding) rememberBinding(binding)
    // Someone without an organization has nothing to open yet (ADR-022).
    await navigate({
      to: binding ? `/${shellOf(binding)}` : "/auth/no-access",
    })
  }
}
