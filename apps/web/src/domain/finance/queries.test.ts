import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { createMockServer } from "@workspace/mocks/node"
import { afterAll, beforeAll, expect, test } from "vitest"

import { debtCorrectionForm, paymentForm, refundForm } from "./forms"
import {
  collectMutation,
  correctDebtMutation,
  debtsQuery,
  exceptionsQuery,
  paymentsQuery,
  refundMutation,
  refundPreviewQuery,
} from "./queries"

const mock = await createMockServer(new Date("2026-11-30T06:00:00.000Z"))
beforeAll(() => {
  mock.server.listen({ onUnhandledFrame: "error" })
  mock.signIn("per_mert")
})
afterAll(() => mock.server.close())

const client = new QueryClient()
const centerId = "ctr_pro_kadikoy"

test("collect, correct and refund, with the records they leave", async () => {
  const debts = await client.fetchQuery(debtsQuery({ centerId }))
  const open = debts.items.find((d) => d.status === "open")
  if (!open) throw new Error("no open debt")

  const collect = new MutationObserver(client, collectMutation)
  await collect.mutate({
    debtId: open.id,
    ...paymentForm.parse({ amountMinor: 100, method: "cash" }),
  })
  const correct = new MutationObserver(client, correctDebtMutation)
  await correct.mutate({
    debtId: open.id,
    ...debtCorrectionForm.parse({ amountMinor: 200, reason: "Yuvarlama" }),
  })

  const preview = await client.fetchQuery(refundPreviewQuery(open.packageId))
  const refund = new MutationObserver(client, refundMutation)
  const done = await refund.mutate({
    packageId: open.packageId,
    ...refundForm.parse({
      amountMinor: preview.suggested.amountMinor,
      method: "cash",
      reason: "Ayrıldı",
    }),
  })
  expect(done.package.status).toBe("closed")

  const payments = await client.fetchQuery(
    paymentsQuery({ personId: open.personId })
  )
  expect(payments.items.some((p) => p.amount.amountMinor === 100)).toBe(true)
  mock.signIn("per_mert")
  const exceptions = await client.fetchQuery(
    exceptionsQuery({ organizationId: "org_pro" })
  )
  expect(exceptions.items.map((e) => e.kind)).toEqual(
    expect.arrayContaining(["debt_correction", "refund"])
  )
})
