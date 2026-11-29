import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { CurrentSession } from "@workspace/contracts/person"

import { shellOf } from "@/components/layouts/navigation"
import {
  lastUsedBinding,
  rememberBinding,
} from "@/features/bindings/api/last-binding"
import { currentSessionQuery } from "@/features/bindings/api/queries"

/** Opens the shell of the person who just signed in. */
export function useSignedIn() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return async (session: CurrentSession) => {
    // Nothing of the previous person may stay cached.
    queryClient.removeQueries()
    queryClient.setQueryData(currentSessionQuery.queryKey, session)
    const binding =
      lastUsedBinding(session.bindings) ?? session.bindings[0] ?? null
    if (binding) rememberBinding(binding)
    // Someone without an organization has nothing to open yet (ADR-022).
    await navigate({
      to: binding ? `/${shellOf(binding)}` : "/auth/no-access",
    })
  }
}
