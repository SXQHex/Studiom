import type { Plan } from "@workspace/contracts/plan"
import type { Tenant } from "@workspace/contracts/platform"
import { expect, test } from "vitest"

import { latestPlans, overNewLimits, planChanges } from "./plans"

const tl = (lira: number) => ({
  amountMinor: lira * 100,
  currency: "TRY" as const,
})

const starter: Plan = {
  id: "starter",
  version: 1,
  name: "Starter",
  limits: {
    centers: { kind: "limited", max: 1 },
    rooms: { kind: "limited", max: 1 },
    disciplines: { kind: "limited", max: 1 },
    instructors: { kind: "limited", max: 1 },
    activeStudents: { kind: "limited", max: 100 },
  },
  features: [],
  priceMonthly: tl(3_000),
  priceYearly: tl(30_000),
}

const tenantOn = (planId: Plan["id"], activeStudents: number): Tenant => ({
  organization: {
    id: `org_${planId}_${activeStudents}`,
    slug: "x",
    name: `${planId} ${activeStudents}`,
    planId,
    planVersion: 1,
    status: "active",
    trialEndsAt: null,
    ownerPersonId: "per_x",
    setupCompleted: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  planName: planId,
  priceMonthly: tl(3_000),
  limits: starter.limits,
  usage: {
    centers: 1,
    rooms: 1,
    disciplines: 1,
    instructors: 1,
    activeStudents,
  },
  owner: { id: "per_x", name: "X Y", email: "x@example.com", status: "active" },
  activeCenters: 1,
})

test("each plan is listed once, by its latest version, cheapest first", () => {
  const pro = Object.assign({}, starter, { id: "pro" as const, name: "Pro" })
  const starter2 = Object.assign({}, starter, { version: 2 })
  expect(
    latestPlans([pro, starter, starter2]).map((p) => `${p.id}@${p.version}`)
  ).toEqual(["starter@2", "pro@1"])
})

test("changes list prices, limits and features in that order", () => {
  const after = Object.assign({}, starter, {
    priceYearly: tl(33_000),
    limits: Object.assign({}, starter.limits, {
      rooms: { kind: "unlimited" as const },
      activeStudents: { kind: "limited" as const, max: 90 },
    }),
    features: ["waitlist" as const],
  })
  expect(planChanges(starter, after)).toEqual([
    { kind: "price", cycle: "yearly", from: tl(30_000), to: tl(33_000) },
    {
      kind: "limit",
      key: "rooms",
      from: { kind: "limited", max: 1 },
      to: { kind: "unlimited" },
    },
    {
      kind: "limit",
      key: "activeStudents",
      from: { kind: "limited", max: 100 },
      to: { kind: "limited", max: 90 },
    },
    { kind: "feature", feature: "waitlist", added: true },
  ])
  expect(planChanges(starter, starter)).toEqual([])
})

test("only organizations on the plan that the new limits no longer cover are named", () => {
  const limits = Object.assign({}, starter.limits, {
    activeStudents: { kind: "limited" as const, max: 90 },
  })
  const over = overNewLimits(
    [tenantOn("starter", 97), tenantOn("starter", 40), tenantOn("pro", 150)],
    "starter",
    limits
  )
  expect(
    over.map((o) => [o.tenant.organization.name, o.key, o.used, o.max])
  ).toEqual([["starter 97", "activeStudents", 97, 90]])
})
