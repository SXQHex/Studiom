import type { Tenant } from "@workspace/contracts/platform"
import { expect, test } from "vitest"

import { platformFigures } from "./figures"

const tenant = (
  id: string,
  status: Tenant["organization"]["status"],
  lira: number
): Tenant => ({
  organization: {
    id,
    slug: id,
    name: id,
    planId: "pro",
    planVersion: 1,
    status,
    trialEndsAt: null,
    ownerPersonId: "per_x",
    setupCompleted: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  planName: "Pro",
  priceMonthly: { amountMinor: lira * 100, currency: "TRY" },
  limits: {
    centers: { kind: "limited", max: 1 },
    rooms: { kind: "unlimited" },
    disciplines: { kind: "unlimited" },
    instructors: { kind: "unlimited" },
    activeStudents: { kind: "limited", max: 250 },
  },
  usage: {
    centers: 1,
    rooms: 1,
    disciplines: 1,
    instructors: 1,
    activeStudents: 1,
  },
  owner: {
    id: "per_x",
    name: "X Y",
    email: "x@example.com",
    status: "active",
  },
  activeCenters: 1,
})

test("only active organizations count toward the monthly revenue", () => {
  const figures = platformFigures([
    tenant("a", "active", 3_000),
    tenant("b", "active", 10_000),
    tenant("c", "trial", 10_000),
    tenant("d", "suspended", 3_000),
  ])
  expect(figures).toMatchObject({ total: 4, active: 2 })
  expect(figures.trials.map((t) => t.organization.id)).toEqual(["c"])
  expect(figures.suspended.map((t) => t.organization.id)).toEqual(["d"])
  expect(figures.monthlyRevenue).toEqual([
    { amountMinor: 1_300_000, currency: "TRY" },
  ])
})
