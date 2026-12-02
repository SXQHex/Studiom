import type { Operation } from "@workspace/contracts/operation"
import { roomsList } from "@workspace/contracts/organization"
import { centerEventsList, eventCreate } from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

// A fixed Monday morning in Istanbul, so every run sees the same desk.
const now = new Date("2026-11-30T06:00:00.000Z")
const day = 86_400_000
const origin = "http://studiom.test"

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

async function post(op: Operation, body: unknown) {
  const response = await fetch(`${origin}${op.path}`, {
    method: "POST",
    body: JSON.stringify(body),
  })
  const data: unknown = await response.json()
  return { status: response.status, data }
}

async function ok<Request extends z.ZodType, Response extends z.ZodType>(
  op: Operation<Request, Response>,
  body: z.input<Request>
): Promise<z.output<Response>> {
  const result = await post(op, body)
  expect(result, JSON.stringify(result.data)).toMatchObject({ status: 200 })
  return op.response.parse(result.data)
}

async function refused<Request extends z.ZodType>(
  op: Operation<Request>,
  body: z.input<Request>,
  reason: string
) {
  expect(await post(op, body)).toEqual({
    status: 409,
    data: { code: "conflict", reason },
  })
}

describe("events (target `etkinlikler`)", () => {
  const moda = "ctr_t_moda"
  const listed = async () =>
    (await ok(centerEventsList, { centerId: moda })).items

  test("every event room is one of the center's rooms", async () => {
    const rooms = (await ok(roomsList, { centerId: moda })).items
    const events = (await ok(centerEventsList, { centerId: moda })).items
    const names = events.map(
      (e) => rooms.find((r) => r.id === e.roomId)?.name ?? e.roomId
    )
    expect(names).toEqual(["Salon A", "Salon B", "Salon A", null, "Salon A"])
  })

  test("the target's events by date, with places and unpaid fees", async () => {
    const items = await listed()
    expect(items.map((e) => [e.title, e.status, e.registered])).toEqual([
      ["Cadılar Bayramı Pratik Gecesi", "done", 5],
      ["Çarşamba Salsa Pratiği", "published", 6],
      ["Tango Milonga Atölyesi", "published", 9],
      ["Açık Hava Dans Pikniği", "draft", 0],
      ["Kış Salsa Kampı", "cancelled", 0],
    ])
    const [, salsa, tango, picnic] = items
    expect(salsa).toMatchObject({ kind: "practice", fee: null, capacity: 12 })
    expect(salsa?.templateIds).toHaveLength(2)
    expect(tango?.fee?.amountMinor).toBe(45_000)
    expect(tango?.due).toMatchObject({
      count: 2,
      amount: { amountMinor: 90_000 },
    })
    expect(tango?.documentId).not.toBeNull()
    expect(picnic).toMatchObject({ roomId: null, capacity: null })
  })

  test("a new event is saved as a draft once its room is free", async () => {
    const [halloween, , tango] = await listed()
    const base = {
      centerId: moda,
      title: "Bachata Atölyesi",
      kind: "workshop" as const,
      startsAt: new Date(now.getTime() + 10 * day).toISOString(),
      endsAt: new Date(now.getTime() + 10 * day + 3 * 3_600_000).toISOString(),
      roomId: tango?.roomId ?? null,
      capacity: 16,
      fee: { amountMinor: 50_000, currency: "TRY" as const },
      templateIds: [],
      instructorIds: tango?.instructorIds ?? [],
      documentId: null,
    }
    const saved = await ok(eventCreate, base)
    expect(saved).toMatchObject({ status: "draft", title: "Bachata Atölyesi" })
    // Earlier today is not the past: the target only refuses an earlier day.
    const earlier = await ok(eventCreate, {
      ...base,
      title: "Sabah pratiği",
      startsAt: "2026-11-30T04:00:00.000Z",
      endsAt: "2026-11-30T05:00:00.000Z",
      roomId: null,
      capacity: null,
    })
    expect(earlier).toMatchObject({ status: "draft" })
    await refused(eventCreate, { ...base, capacity: 40 }, "over_room_limit")
    await refused(
      eventCreate,
      {
        ...base,
        startsAt: halloween?.startsAt ?? "",
        endsAt: halloween?.endsAt ?? "",
      },
      "in_past"
    )
    await refused(
      eventCreate,
      {
        ...base,
        startsAt: tango?.startsAt ?? "",
        endsAt: tango?.endsAt ?? "",
      },
      "room_busy"
    )
  })
})
