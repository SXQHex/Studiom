import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  announcementDelete,
  announcementPublish,
  announcementSave,
  announcementsList,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export const announcementsQuery = queryOptions({
  queryKey: ["announcements"],
  queryFn: () => callOperation(announcementsList, {}),
})

/** A sent announcement also lands in the platform audit log. */
function useRefreshAnnouncements() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      ["announcements", "platformAudit"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    )
}

export function useSaveAnnouncement() {
  const refresh = useRefreshAnnouncements()
  return useMutation({
    mutationFn: (input: z.input<typeof announcementSave.request>) =>
      callOperation(announcementSave, input),
    onSuccess: refresh,
  })
}

/**
 * Saves the draft as it stands, then sends it. `onSaved` hands back the draft's
 * id, so a retry after a failed send saves the same draft, not a new one.
 */
export function usePublishAnnouncement(onSaved: (id: string) => void) {
  const refresh = useRefreshAnnouncements()
  return useMutation({
    mutationFn: async (input: z.input<typeof announcementSave.request>) => {
      const draft = await callOperation(announcementSave, input)
      onSaved(draft.id)
      return callOperation(announcementPublish, { id: draft.id })
    },
    onSettled: refresh,
  })
}

export function useDeleteAnnouncement() {
  const refresh = useRefreshAnnouncements()
  return useMutation({
    mutationFn: (id: string) => callOperation(announcementDelete, { id }),
    onSuccess: refresh,
  })
}
