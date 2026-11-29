import type { Center, Organization } from "@workspace/contracts/organization"
import { expect, test } from "vitest"

import type { StudioWorkspace } from "@/domain/bindings/workspaces"

import { centerGroups } from "./center-groups"

const labels = { center: "Merkez", organizationWide: "Tüm organizasyon" }

const organization = (id: string, name: string): Organization => ({
  id,
  slug: id,
  name,
  planId: "pro",
  planVersion: 1,
  status: "active",
  trialEndsAt: null,
  ownerPersonId: "per_test",
  setupCompleted: true,
  createdAt: "2026-01-01T00:00:00.000Z",
})

const center = (id: string, name: string): Center => ({
  id,
  organizationId: "org",
  slug: id,
  name,
  city: "İzmir",
  timeZone: "Europe/Istanbul",
  currency: "TRY",
  status: "active",
})

const base = {
  personId: "per_test",
  status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
}

const withCenter: StudioWorkspace = {
  organization: organization("a", "Ada Dans"),
  management: null,
  centers: [
    {
      center: center("ctr", "Karşıyaka"),
      binding: {
        ...base,
        id: "bnd_center",
        scope: "center",
        organizationId: "a",
        centerId: "ctr",
        role: "center_manager",
        modules: [],
      },
    },
  ],
}

const managedOnly: StudioWorkspace = {
  organization: organization("b", "Bora Yoga"),
  management: {
    ...base,
    id: "bnd_org",
    scope: "organization",
    organizationId: "b",
    role: "owner",
  },
  centers: [],
}

test("one studio lists its centers under one heading", () => {
  expect(centerGroups([withCenter], labels)).toEqual([
    {
      label: "Merkez",
      teams: [{ id: "bnd_center", logo: "AD", name: "Karşıyaka" }],
    },
  ])
  // Managing it alone adds no row: there is nowhere else to go.
  expect(centerGroups([managedOnly], labels)).toEqual([])
})

test("several studios are headings; a managed one is a single row", () => {
  const groups = centerGroups([withCenter, managedOnly], labels)
  expect(groups.map((g) => g.label)).toEqual(["Ada Dans", "Bora Yoga"])
  expect(groups[1]?.teams).toEqual([
    { id: "bnd_org", logo: "BY", name: "Tüm organizasyon" },
  ])
})
