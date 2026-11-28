import type { Organization } from "@workspace/contracts/organization"
import type { Binding } from "@workspace/contracts/person"
import { expect, test } from "vitest"

import { placesOf } from "./places"

const base = {
  personId: "per_test",
  status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
}
const platform: Binding = {
  ...base,
  id: "bnd_platform",
  scope: "platform",
  role: "platform_owner",
}
const owner = (organizationId: string): Binding => ({
  ...base,
  id: `bnd_${organizationId}`,
  scope: "organization",
  organizationId,
  role: "owner",
})
const manager: Binding = {
  ...base,
  id: "bnd_center",
  scope: "center",
  organizationId: "org_b",
  centerId: "ctr",
  role: "center_manager",
  modules: [],
}
const named = (id: string, name: string): Organization => ({
  id,
  slug: "slug",
  name,
  planId: "pro",
  planVersion: 1,
  status: "active",
  trialEndsAt: null,
  ownerPersonId: "per_test",
  setupCompleted: true,
  createdAt: "2026-01-01T00:00:00.000Z",
})

test("Platform, the organizations by their names, then Ben", () => {
  const places = placesOf(
    [owner("org_b"), manager, owner("org_a"), platform],
    [named("org_a", "Zeytin"), named("org_b", "Ada")]
  )
  expect(places.map((p) => p.name ?? p.shell)).toEqual([
    "platform",
    "Ada",
    "Zeytin",
    "me",
  ])
  // The center binding opens both menu groups of that organization.
  expect(places[1]?.binding?.id).toBe("bnd_center")
})

test("a single binding has no switcher", () => {
  expect(placesOf([platform], [])).toEqual([])
  expect(placesOf([owner("org_a")], [])).toEqual([])
})
