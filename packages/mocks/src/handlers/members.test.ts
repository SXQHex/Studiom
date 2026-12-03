import type { Operation } from "@workspace/contracts/operation"
import { centerMembersList, peopleInvite } from "@workspace/contracts/profile"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"
import { nameFromEmail } from "./people"

// The target's "now": Wednesday 4 November 2026, 14:20 in Istanbul.
const now = new Date("2026-11-04T11:20:00.000Z")
const origin = "http://studiom.test"
const moda = "ctr_t_moda"

let mock: Awaited<ReturnType<typeof createMockServer>>
beforeAll(async () => {
  mock = await createMockServer(now)
  mock.server.listen({ onUnhandledFrame: "error" })
})
afterAll(() => mock.server.close())
beforeEach(() => {
  mock.setNow(now)
  mock.signIn("per_mert")
})

async function ok<Request extends z.ZodType, Response extends z.ZodType>(
  op: Operation<Request, Response>,
  body: z.input<Request>
): Promise<z.output<Response>> {
  const response = await fetch(`${origin}${op.path}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  const data: unknown = await response.json()
  expect({ status: response.status, data }).toMatchObject({ status: 200 })
  return op.response.parse(data)
}

describe("the center's members (target `uyeler`)", () => {
  test("rows carry the state, the credit, the next class and the debt", async () => {
    const list = await ok(centerMembersList, { centerId: moda })
    const of = (name: string) => list.items.find((m) => m.name === name)
    expect(list.items.slice(0, 3).map((m) => m.name)).toEqual([
      "Cem Demir",
      "Selin Aksoy",
      "Burak Kaya",
    ])
    expect(of("Cem Demir")).toMatchObject({
      email: "cem.demir@ornek.test",
      active: true,
      credit: { kind: "period", until: "2026-11-30", ended: false },
      next: "2026-11-04T11:30:00.000Z",
      debt: null,
    })
    expect(of("Selin Aksoy")?.credit).toEqual({
      kind: "count",
      left: 5,
      total: 8,
    })
    expect(of("Kerem Zorlu")).toMatchObject({
      debt: { amountMinor: 45_000, currency: "TRY" },
    })
    expect(of("Aylin Polat")).toMatchObject({
      active: false,
      credit: { kind: "count", left: 0, total: 8 },
    })
    expect(of("Emre Vural")).toMatchObject({
      active: false,
      credit: { kind: "period", until: "2026-10-30", ended: true },
    })
    expect(list.limit).not.toBeNull()
  })

  test("records entered twice close the list and are counted for merging", async () => {
    const list = await ok(centerMembersList, { centerId: moda })
    expect(list.items.slice(-3)).toMatchObject([
      {
        name: "Selin Aksoy",
        email: null,
        active: false,
        credit: { kind: "count", left: 0, total: 1 },
        debt: null,
      },
      {
        name: "Cem Demir",
        email: "cem.d@ornek.test",
        debt: { amountMinor: 15_000, currency: "TRY" },
      },
      { name: "Merve Tan", email: "merve.tan2@ornek.test" },
    ])
    expect(list.mergeSuggestions).toBe(3)
  })

  test("the state filter and the search narrow the list", async () => {
    const passive = await ok(centerMembersList, {
      centerId: moda,
      status: "passive",
    })
    expect(passive.items.map((m) => m.name)).toEqual([
      "Aylin Polat",
      "Emre Vural",
      "Selin Aksoy",
      "Cem Demir",
      "Merve Tan",
    ])
    const found = await ok(centerMembersList, { centerId: moda, query: "kER" })
    expect(found.items.map((m) => m.name)).toEqual(["Kerem Zorlu"])
  })

  test("an invitation by e-mail alone reads the name from the address", async () => {
    expect(nameFromEmail("ada.ersoy@ornek.test")).toEqual({
      firstName: "Ada",
      lastName: "Ersoy",
    })
    expect(nameFromEmail("defne@ornek.test")).toEqual({
      firstName: "Defne",
      lastName: "",
    })
    const { person, binding } = await ok(peopleInvite, {
      centerId: moda,
      email: "Ada.Ersoy@ornek.test",
      activate: false,
    })
    expect(person).toMatchObject({ firstName: "Ada", lastName: "Ersoy" })
    expect(binding).toMatchObject({
      status: "invited",
      activateOnAccept: false,
    })
    const list = await ok(centerMembersList, { centerId: moda, query: "ada" })
    expect(list.items).toMatchObject([
      { name: "Ada Ersoy", active: false, credit: { kind: "none" } },
    ])
  })
})
