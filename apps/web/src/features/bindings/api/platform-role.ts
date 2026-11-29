import { useQuery } from "@tanstack/react-query"
import type { Binding } from "@workspace/contracts/person"

import { currentSessionQuery } from "./queries"

type PlatformRole = Extract<Binding, { scope: "platform" }>["role"]

/**
 * The signed-in person's Platform role, for actions only the owner sees
 * (ADR-003). The backend checks again; this only decides what is drawn.
 */
export function usePlatformRole(): PlatformRole | null {
  const { data } = useQuery(currentSessionQuery)
  const binding = data?.bindings.find(
    (b) => b.scope === "platform" && b.status === "active"
  )
  return binding?.scope === "platform" ? binding.role : null
}
