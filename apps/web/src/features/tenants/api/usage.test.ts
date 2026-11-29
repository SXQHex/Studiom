import type { Tenant } from "@workspace/contracts/platform"
import { expect, test } from "vitest"

import { limitsNearlyFull } from "./usage"

const tenant = (usage: Tenant["usage"]): Tenant => ({
  organization: {
    id: "org_x",
    slug: "x",
    name: "X",
    planId: "starter",
    planVersion: 1,
    status: "active",
    trialEndsAt: null,
    ownerPersonId: "per_x",
    setupCompleted: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  planName: "Starter",
  priceMonthly: { amountMinor: 300_000, currency: "TRY" },
  limits: {
    centers: { kind: "limited", max: 1 },
    rooms: { kind: "limited", max: 4 },
    disciplines: { kind: "unlimited" },
    instructors: { kind: "limited", max: 10 },
    activeStudents: { kind: "limited", max: 100 },
  },
  usage,
  owner: {
    id: "per_x",
    name: "X Y",
    email: "x@example.com",
    status: "active",
  },
  activeCenters: 1,
})

test("limits at 80 % or more are listed, fullest first; one-unit limits never", () => {
  const full = limitsNearlyFull(
    tenant({
      centers: 1,
      rooms: 3,
      disciplines: 40,
      instructors: 8,
      activeStudents: 97,
    })
  )
  expect(full.map((u) => u.key)).toEqual(["activeStudents", "instructors"])
})

test("an unlimited key is never near its limit", () => {
  expect(
    limitsNearlyFull(
      tenant({
        centers: 0,
        rooms: 0,
        disciplines: 999,
        instructors: 0,
        activeStudents: 0,
      })
    )
  ).toEqual([])
})
