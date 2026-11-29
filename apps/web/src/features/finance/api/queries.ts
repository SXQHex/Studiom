import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { debtsList, paymentsList } from "@workspace/contracts/commerce"
import { exceptionsList } from "@workspace/contracts/exception"
import { paymentRecord } from "@workspace/contracts/finance"
import type { z } from "zod"

import { callOperation } from "@/lib/api/client"

export function paymentsQuery(filter: z.input<typeof paymentsList.request>) {
  return queryOptions({
    queryKey: ["finance", "payments", filter],
    queryFn: () => callOperation(paymentsList, filter),
  })
}

export function debtsQuery(filter: z.input<typeof debtsList.request>) {
  return queryOptions({
    queryKey: ["finance", "debts", filter],
    queryFn: () => callOperation(debtsList, filter),
  })
}

/** The organization's exceptions, newest first (ADR-003). */
export function exceptionsQuery(
  filter: z.input<typeof exceptionsList.request>
) {
  return queryOptions({
    queryKey: ["finance", "exceptions", filter],
    queryFn: () => callOperation(exceptionsList, filter),
  })
}

export const collectMutation = mutationOptions({
  mutationFn: (input: z.input<typeof paymentRecord.request>) =>
    callOperation(paymentRecord, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})
