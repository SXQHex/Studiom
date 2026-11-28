import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { debtsList, paymentsList } from "@workspace/contracts/commerce"
import { exceptionsList } from "@workspace/contracts/exception"
import {
  creditApply,
  debtCorrect,
  memberCreditsList,
  packageRefund,
  paymentRecord,
  refundPreview,
} from "@workspace/contracts/finance"
import type { z } from "zod"

import { callOperation } from "@/api/client"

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

/** What a refund would do; asked before it is confirmed. */
export function refundPreviewQuery(packageId: string) {
  return queryOptions({
    queryKey: ["finance", "refund-preview", packageId],
    queryFn: () => callOperation(refundPreview, { packageId }),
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

export const correctDebtMutation = mutationOptions({
  mutationFn: (input: z.input<typeof debtCorrect.request>) =>
    callOperation(debtCorrect, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

export const refundMutation = mutationOptions({
  mutationFn: (input: z.input<typeof packageRefund.request>) =>
    callOperation(packageRefund, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})

/** What a center owes members after package changes. */
export function creditsQuery(
  filter: z.input<typeof memberCreditsList.request>
) {
  return queryOptions({
    queryKey: ["finance", "credits", filter],
    queryFn: () => callOperation(memberCreditsList, filter),
  })
}

export const applyCreditMutation = mutationOptions({
  mutationFn: (input: z.input<typeof creditApply.request>) =>
    callOperation(creditApply, input),
  onSuccess: (_data, _input, _result, { client }) => client.invalidateQueries(),
})
