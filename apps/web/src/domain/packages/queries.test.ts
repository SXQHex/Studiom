import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { createMockServer } from "@workspace/mocks/node"
import { afterAll, beforeAll, expect, test } from "vitest"

import { freezeForm, saleForm, saleRequest } from "./forms"
import {
  centerPricesQuery,
  freezeMutation,
  packagesQuery,
  sellMutation,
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

test("read the price, sell, freeze and thaw a package", async () => {
  const prices = await client.fetchQuery(centerPricesQuery(centerId))
  const dance = prices.items.find((p) => p.template.id === "tpl_pro_dance8")
  const amountMinor = dance?.price.amountMinor ?? 0
  const member = mock.db.bindings
    .findMany((q) => q.where({ status: "active" }))
    .find((b) => b.scope === "member" && b.homeCenterId === centerId)
  if (!member) throw new Error("no member")
  const form = saleForm.parse({
    templateId: "tpl_pro_dance8",
    amountMinor,
    startsOn: "2026-11-30",
    paidMinor: 0,
    method: "cash",
    reason: "",
  })
  const sell = new MutationObserver(client, sellMutation)
  const sale = await sell.mutate(
    saleRequest(form, { centerId, personId: member.personId })
  )
  expect(sale.debt?.amount.amountMinor).toBe(amountMinor)
  const packageId = sale.package.id
  const freeze = new MutationObserver(client, freezeMutation)
  await freeze.mutate({ packageId, ...freezeForm.parse({ days: 3 }) })
  const thaw = new MutationObserver(client, unfreezeMutation)
  await thaw.mutate({ packageId })
  const owned = await client.fetchQuery(
    packagesQuery({ personId: member.personId })
  )
  expect(owned.items.find((p) => p.id === packageId)).toMatchObject({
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
