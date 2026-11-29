import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { waitlistOfferCreate, waitlistsList } from "@workspace/contracts/desk"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** Everyone waiting for an upcoming session of the center, in queue order. */
export function waitlistsQuery(centerId: string) {
  return queryOptions({
    queryKey: ["sessions", "waitlists", centerId],
    queryFn: () => callOperation(waitlistsList, { centerId }),
  })
}

/** How long a place is held for the person offered it, by default. */
export const offerHours = [2, 6, 12, 24] as const

export const offerPlaceMutation = mutationOptions({
  mutationFn: (input: z.input<typeof waitlistOfferCreate.request>) =>
    callOperation(waitlistOfferCreate, input),
  onSuccess: (_data, _input, _result, { client }) =>
    client.invalidateQueries({ queryKey: ["sessions"] }),
})
