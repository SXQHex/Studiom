import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"
import type { Operation } from "@workspace/contracts/operation"
import {
  disciplineDelete,
  disciplineRowsList,
  disciplineSave,
  disciplineStatusSet,
  documentCreate,
  documentDraftSave,
  documentPublish,
  documentsList,
  messageTemplateSave,
  messageTemplateStatusSet,
  messageTemplatesList,
  policiesGet,
  policiesPublish,
  reminderSettingsGet,
  reminderSettingsSave,
  workScheduleGet,
  workScheduleSave,
} from "@workspace/contracts/organization-admin"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export function disciplinesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "disciplines"],
    queryFn: () => callOperation(disciplineRowsList, { organizationId }),
  })
}

export function workScheduleQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "workSchedule"],
    queryFn: () => callOperation(workScheduleGet, { organizationId }),
  })
}

export function messageTemplatesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "templates"],
    queryFn: () => callOperation(messageTemplatesList, { organizationId }),
  })
}

export function reminderSettingsQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "reminders"],
    queryFn: () => callOperation(reminderSettingsGet, { organizationId }),
  })
}

export function documentsQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "documents"],
    queryFn: () => callOperation(documentsList, { organizationId }),
  })
}

export function policiesQuery(organizationId: string) {
  return queryOptions({
    queryKey: ["definitions", organizationId, "policies"],
    queryFn: () => callOperation(policiesGet, { organizationId }),
  })
}

/**
 * A definitions change: everything under the organization's definitions is
 * read again. A discipline also changes the plan usage the shell shows, so the
 * shell loader runs again too.
 */
function useDefinitionMutation<
  Request extends z.ZodType,
  Response extends z.ZodType,
>(op: Operation<Request, Response>, options: { usage?: boolean } = {}) {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: z.input<Request>) => callOperation(op, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["definitions"] })
      if (options.usage) {
        await queryClient.invalidateQueries({ queryKey: ["capabilities"] })
        await router.invalidate()
      }
    },
  })
}

export const useSaveDiscipline = () =>
  useDefinitionMutation(disciplineSave, { usage: true })
export const useSetDisciplineStatus = () =>
  useDefinitionMutation(disciplineStatusSet, { usage: true })
export const useDeleteDiscipline = () =>
  useDefinitionMutation(disciplineDelete, { usage: true })
export const useSaveWorkSchedule = () => useDefinitionMutation(workScheduleSave)
export const useSaveTemplate = () => useDefinitionMutation(messageTemplateSave)
export const useSetTemplateStatus = () =>
  useDefinitionMutation(messageTemplateStatusSet)
export const useSaveReminders = () =>
  useDefinitionMutation(reminderSettingsSave)
export const useCreateDocument = () => useDefinitionMutation(documentCreate)
export const useSaveDocumentDraft = () =>
  useDefinitionMutation(documentDraftSave)
export const usePublishDocument = () => useDefinitionMutation(documentPublish)
export const usePublishPolicies = () => useDefinitionMutation(policiesPublish)
