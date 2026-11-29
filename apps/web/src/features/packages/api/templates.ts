import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import type { Operation } from "@workspace/contracts/operation"
import {
  packageTemplateRowsList,
  packageTemplateSave,
  packageTemplateStatusSet,
} from "@workspace/contracts/package-templates"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

/** Organizasyon › Tanımlar › Paketler: the newest version of every template (T31). */
export function templateRowsQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["packages", "templateRows", organizationId],
    queryFn: () => callOperation(packageTemplateRowsList, { organizationId }),
  })
}

/** A template change: templates, prices and sales read them, so all of "packages" reloads. */
function useTemplateMutation<
  Request extends z.ZodType,
  Response extends z.ZodType,
>(op: Operation<Request, Response>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: z.input<Request>) => callOperation(op, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }),
  })
}

export const useSaveTemplate = () => useTemplateMutation(packageTemplateSave)
export const useSetTemplateStatus = () =>
  useTemplateMutation(packageTemplateStatusSet)
