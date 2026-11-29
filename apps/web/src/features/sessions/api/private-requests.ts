import { mutationOptions, queryOptions } from "@tanstack/react-query"
import {
  privateRequestRespond,
  privateRequestsList,
} from "@workspace/contracts/desk"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export function privateRequestsQuery(centerId: string) {
  return queryOptions({
    queryKey: ["private-requests", centerId],
    queryFn: () => callOperation(privateRequestsList, { centerId }),
  })
}

/** Accept one of the asked times, propose another or decline with a reason. */
export const respondToRequestMutation = mutationOptions({
  mutationFn: (input: z.input<typeof privateRequestRespond.request>) =>
    callOperation(privateRequestRespond, input),
  onSuccess: (_data, _input, _result, { client }) =>
    client.invalidateQueries({ queryKey: ["private-requests"] }),
})
