import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { createMockServer } from "@workspace/mocks/node"
import { afterAll, beforeAll, expect, test } from "vitest"

import { paymentForm } from "./forms"
import {
  collectMutation,
  debtsQuery,
  exceptionsQuery,
  paymentsQuery,
} from "./queries"

const mock = await createMockServer(new Date("2026-11-30T06:00:00.000Z"))
beforeAll(() => {
  mock.server.listen({ onUnhandledFrame: "error" })
  mock.signIn("per_mert")
})
afterAll(() => mock.server.close())

const client = new QueryClient()
const centerId = "ctr_pro_kadikoy"

test("collect a debt and read the money and exception lists", async () => {
  const debts = await client.fetchQuery(debtsQuery({ centerId }))
  const open = debts.items.find((d) => d.status === "open")
  if (!open) throw new Error("no open debt")
  const collect = new MutationObserver(client, collectMutation)
  await collect.mutate({
    debtId: open.id,
    ...paymentForm.parse({ amountMinor: 100, method: "cash" }),
  })
  const payments = await client.fetchQuery(
    paymentsQuery({ personId: open.personId })
  )
  expect(payments.items.some((p) => p.amount.amountMinor === 100)).toBe(true)
  const exceptions = await client.fetchQuery(
    exceptionsQuery({ organizationId: "org_business" })
  )
  expect(exceptions.total).toBeGreaterThan(0)
})
