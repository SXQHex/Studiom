import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { centerEventsList, eventCreate } from "@workspace/contracts/schedule"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** The center's events with their places and unpaid fees (target `etkinlikler`). */
export function centerEventsQuery(centerId: string) {
  return queryOptions({
    queryKey: ["events", "center", centerId],
    queryFn: () => callOperation(centerEventsList, { centerId }),
  })
}

/** A new event saved as a draft; the program shows events too, so all views read again. */
export const createEventMutation = mutationOptions({
  mutationFn: (input: z.input<typeof eventCreate.request>) =>
    callOperation(eventCreate, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})
