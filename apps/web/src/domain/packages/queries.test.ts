import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { applyCreditMutation, creditsQuery } from "@/domain/finance/queries"
import { createMockServer } from "@workspace/mocks/node"
import { afterAll, beforeAll, expect, test } from "vitest"

import { creditsForm, freezeForm, saleForm, saleRequest } from "./forms"
import {
  adjustCreditsMutation,
  centerPricesQuery,
  changePackageMutation,
  changePreviewQuery,
  freezeMutation,
  packagesQuery,
  sellMutation,
  setPriceMutation,
  unfreezeMutation,
} from "./queries"

const now = new Date("2026-11-30T06:00:00.000Z")
const mock = await createMockServer(now)
beforeAll(() => {
  mock.server.listen({ onUnhandledFrame: "error" })
  mock.signIn("per_mert")
})
afterAll(() => mock.server.close())

const client = new QueryClient()
const centerId = "ctr_pro_kadikoy"

test("price, sell, freeze, thaw and adjust a package", async () => {
  const setPrice = new MutationObserver(client, setPriceMutation)
  await setPrice.mutate({
    centerId,
    templateId: "tpl_pro_dance8",
    amountMinor: 300_000,
  })
  const prices = await client.fetchQuery(centerPricesQuery(centerId))
  const dance = prices.items.find((p) => p.template.id === "tpl_pro_dance8")
  expect(dance?.price.amountMinor).toBe(300_000)

  const member = mock.db.bindings
    .findMany((q) => q.where({ status: "active" }))
    .find((b) => b.scope === "member" && b.homeCenterId === centerId)
  if (!member) throw new Error("no member")
  const form = saleForm.parse({
    templateId: "tpl_pro_dance8",
    amountMinor: 300_000,
    startsOn: "2026-11-30",
    paidMinor: 0,
    method: "cash",
    reason: "",
  })
  const sell = new MutationObserver(client, sellMutation)
  const sale = await sell.mutate(
    saleRequest(form, { centerId, personId: member.personId })
  )
  expect(sale.payment).toBeNull()
  expect(sale.debt?.amount.amountMinor).toBe(300_000)

  const packageId = sale.package.id
  const freeze = new MutationObserver(client, freezeMutation)
  await freeze.mutate({ packageId, ...freezeForm.parse({ days: 3 }) })
  const thaw = new MutationObserver(client, unfreezeMutation)
  await thaw.mutate({ packageId })
  const adjust = new MutationObserver(client, adjustCreditsMutation)
  await adjust.mutate({
    packageId,
    ...creditsForm.parse({ delta: 1, reason: "Hediye" }),
  })
  const owned = await client.fetchQuery(
    packagesQuery({ personId: member.personId })
  )
  expect(owned.items.find((p) => p.id === packageId)).toMatchObject({
    creditsTotal: 9,
    freezeDaysUsed: 0,
    status: "active",
  })
})

test("the sale form refuses paying more than the price", () => {
  expect(
    saleForm.safeParse({
      templateId: "t",
      amountMinor: 1,
      startsOn: "2026-11-30",
      paidMinor: 2,
      method: "cash",
      reason: "",
    }).success
  ).toBe(false)
  expect(
    saleRequest(
      {
        templateId: "t",
        amountMinor: 5,
        startsOn: "2026-11-30",
        paidMinor: 5,
        method: "card",
        reason: "x",
      },
      { centerId, personId: "p" }
    )
  ).toMatchObject({ payment: { amountMinor: 5 }, reason: "x" })
})

test("change a paid package, then use the credit on a debt", async () => {
  mock.signIn("per_mert")
  const member = mock.db.bindings
    .findMany((q) => q.where({ status: "active" }))
    .filter((b) => b.scope === "member" && b.homeCenterId === centerId)[1]
  if (!member) throw new Error("no member")
  const target = { centerId, personId: member.personId }
  const sell = new MutationObserver(client, sellMutation)
  const paid = await sell.mutate({
    ...target,
    templateId: "tpl_pro_reformer10",
    payment: { amountMinor: 750_000, method: "cash" },
  })
  const input = {
    packageId: paid.package.id,
    templateId: "tpl_pro_dance8",
  }
  const preview = await client.fetchQuery(changePreviewQuery(input))
  expect(preview.surplus.amountMinor).toBeGreaterThan(0)
  const change = new MutationObserver(client, changePackageMutation)
  await change.mutate(input)
  const owing = await sell.mutate({
    ...target,
    templateId: "tpl_pro_dance8",
  })
  const credits = await client.fetchQuery(
    creditsQuery({ personId: member.personId })
  )
  const apply = new MutationObserver(client, applyCreditMutation)
  const result = await apply.mutate({
    creditId: credits.items[0]?.id ?? "",
    debtId: owing.debt?.id ?? "",
  })
  expect(result.debt.amount.amountMinor).toBeLessThan(
    owing.debt?.amount.amountMinor ?? 0
  )
})
