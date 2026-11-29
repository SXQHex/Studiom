import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import {
  platformSettingsGet,
  platformSettingsSave,
} from "@workspace/contracts/platform"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** The platform's defaults; the help page reads the support e-mail from them. */
export const platformSettingsQuery = queryOptions({
  queryKey: ["platformSettings"],
  queryFn: () => callOperation(platformSettingsGet, {}),
})

/** A saved change also lands in the platform audit log. */
export function useSaveSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: z.input<typeof platformSettingsSave.request>) =>
      callOperation(platformSettingsSave, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(platformSettingsQuery.queryKey, saved)
      return queryClient.invalidateQueries({ queryKey: ["platformAudit"] })
    },
  })
}
