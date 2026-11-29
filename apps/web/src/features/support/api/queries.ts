import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  supportSessionCurrent,
  supportSessionElevate,
  supportSessionEnd,
  supportSessionsList,
  supportSessionStart,
  supportTicketsList,
  type SupportTicket,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { rememberBinding } from "@/features/bindings/api/last-binding"
import { currentSessionQuery } from "@/features/bindings/api/queries"
import { callOperation } from "@/lib/api/client"

export type TicketStatus = SupportTicket["status"]

export function supportTicketsQuery(status?: TicketStatus) {
  return queryOptions({
    queryKey: ["supportTickets", status ?? "all"],
    queryFn: () =>
      callOperation(supportTicketsList, status === undefined ? {} : { status }),
  })
}

/** Every support session, newest first: the log ADR-001 asks for. */
export const supportSessionsQuery = queryOptions({
  queryKey: ["supportSessions"],
  queryFn: () => callOperation(supportSessionsList, {}),
})

/** The signed-in person's running support session, or null. */
export const supportCurrentQuery = queryOptions({
  queryKey: ["supportCurrent"],
  queryFn: () => callOperation(supportSessionCurrent, {}),
})

/** A support session changes the session's bindings, so both reload. */
function useRefreshSupport() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      // Fetched with its options: sign-in seeds the session with setQueryData,
      // so the cached entry may have no query function to refetch with.
      queryClient.fetchQuery({ ...currentSessionQuery, staleTime: 0 }),
      ...[["supportCurrent"], ["supportSessions"]].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey, refetchType: "all" })
      ),
    ])
}

/**
 * Starts a session and makes its binding the remembered one, so the Yönetim shell
 * opens in the tenant and not in an organization the person works in.
 */
export function useStartSupport() {
  const refresh = useRefreshSupport()
  return useMutation({
    mutationFn: (input: z.input<typeof supportSessionStart.request>) =>
      callOperation(supportSessionStart, input),
    onSuccess: async ({ binding }) => {
      rememberBinding(binding)
      await refresh()
    },
  })
}

export function useElevateSupport() {
  const refresh = useRefreshSupport()
  return useMutation({
    mutationFn: (input: z.input<typeof supportSessionElevate.request>) =>
      callOperation(supportSessionElevate, input),
    onSuccess: refresh,
  })
}

export function useEndSupport() {
  const refresh = useRefreshSupport()
  return useMutation({
    mutationFn: (sessionId: string) =>
      callOperation(supportSessionEnd, { sessionId }),
    onSuccess: refresh,
  })
}
