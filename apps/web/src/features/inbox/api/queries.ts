import { mutationOptions, queryOptions } from "@tanstack/react-query"
import {
  inboxList,
  inboxUpdate,
  type InboxFolder,
} from "@workspace/contracts/desk"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export function inboxQuery(centerId: string, folder: InboxFolder) {
  return queryOptions({
    queryKey: ["inbox", centerId, folder],
    queryFn: () => callOperation(inboxList, { centerId, folder }),
  })
}

/** Reading, archiving or bringing a message back; both folders refresh. */
export const updateMessageMutation = mutationOptions({
  mutationFn: (input: z.input<typeof inboxUpdate.request>) =>
    callOperation(inboxUpdate, input),
  onSuccess: (_data, _input, _result, { client }) =>
    client.invalidateQueries({ queryKey: ["inbox"] }),
})
