import type { Center, Organization } from "@workspace/contracts/organization"
import {
  centersList,
  organizationsList,
} from "@workspace/contracts/organization"
import { signInAs } from "@workspace/contracts/person"
import { createMockServer } from "@workspace/mocks/node"
import { afterAll, beforeAll, expect, test } from "vitest"

import { callOperation } from "@/lib/api/client"

import { workspacesOf } from "./workspaces"

const mock = await createMockServer()
beforeAll(() => mock.server.listen({ onUnhandledFrame: "error" }))
afterAll(() => mock.server.close())

let organizations: Organization[] = []
let centers: Center[] = []

beforeAll(async () => {
  organizations = (await callOperation(organizationsList, {})).items
  const lists = await Promise.all(
    organizations.map(({ id }) =>
      callOperation(centersList, { organizationId: id })
    )
  )
  centers = lists.flatMap((list) => list.items)
})

const bindingsOf = async (personId: string) =>
  (await callOperation(signInAs, { personId })).bindings

test("an organization lists the centers the person works in", async () => {
  const workspaces = workspacesOf(
    await bindingsOf("per_deniz"),
    organizations,
    centers
  )
  expect(workspaces.map((s) => s.organization.id)).toEqual(["org_business"])
  expect(workspaces[0]?.management).not.toBeNull()
  expect(workspaces[0]?.centers.length).toBeGreaterThan(0)
})

test("someone in two organizations gets both, by name", async () => {
  const [first, second] = await Promise.all([
    bindingsOf("per_mert"),
    bindingsOf("per_ayse"),
  ])
  const workspaces = workspacesOf([...first, ...second], organizations, centers)
  expect(workspaces.map((s) => s.organization.id)).toEqual([
    "org_starter",
    "org_pro",
  ])
})

test("a member has no workspace", async () => {
  const bindings = await bindingsOf("per_ece")
  expect(workspacesOf(bindings, organizations, centers)).toEqual([])
})
