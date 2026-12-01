import type { Operation } from "@workspace/contracts/operation"
import {
  eventsList,
  instructorSchedulesList,
  sessionsUpdate,
  type Session,
} from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

// The target's today, Wednesday 4 November 2026, in the morning at Moda.
const now = new Date("2026-11-04T07:00:00.000Z")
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
  mock.signIn("per_t_ayse_yilmaz")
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

/** Moda's upcoming session with this title, the soonest first. */
function next(title: string): Session {
  const [found] = mock.db.sessions.findMany(
    (q) =>
      q.where({
        centerId: moda,
        title,
        status: "scheduled",
        startsAt: (startsAt) => Date.parse(startsAt) > now.getTime(),
      }),
    { orderBy: { startsAt: "asc" } }
  )
  if (!found) throw new Error(`no ${title}`)
  return found
}

/** One of the target studio's instructors, by first name. */
const person = (first: string) => {
  const found = mock.db.people.findFirst((q) =>
    q.where({ firstName: first, id: (id) => id.startsWith("per_t_") })
  )
  if (!found) throw new Error(`no ${first}`)
  return found.id
}

describe("the program's events and teaching hours", () => {
  test("events of the week come with their room", async () => {
    const { items } = await ok(eventsList, {
      centerId: moda,
      from: "2026-11-01T21:00:00.000Z",
      to: "2026-11-08T21:00:00.000Z",
    })
    expect(items.map((e) => [e.title, e.status])).toEqual([
      ["Çarşamba Salsa Pratiği", "published"],
    ])
    expect(items[0]?.roomId).toBe("room_t_moda_salonb")
  })

  test("each instructor has class types, hours and leaves", async () => {
    const { items } = await ok(instructorSchedulesList, { centerId: moda })
    const elif = items.find((s) => s.personId === person("Elif"))
    expect(elif?.classes).toEqual(["Salsa başlangıç", "Arjantin tango teknik"])
    expect(elif?.week?.[0]).toEqual({ from: "14:00", to: "21:00" })
    expect(elif?.week?.[1]).toBeNull()
    expect(elif?.leaves).toEqual([
      { from: "2026-11-23", to: "2026-11-27", reason: "Yıllık izin" },
    ])
  })

  test("a teacher who does not give the class cannot take it", async () => {
    const session = next("Pilates mat")
    expect(
      await post(sessionsUpdate, {
        sessionId: session.id,
        scope: "this",
        changes: { instructorId: person("Mert") },
      })
    ).toEqual({
      status: 409,
      data: { code: "conflict", reason: "not_teaching_class" },
    })
  })

  test("a teacher outside their hours cannot take the class", async () => {
    // Bachata başlangıç on Monday at 18:30; Kaan teaches on Tuesdays and Fridays only.
    const session = next("Bachata başlangıç")
    expect(
      await post(sessionsUpdate, {
        sessionId: session.id,
        scope: "this",
        changes: { instructorId: person("Kaan") },
      })
    ).toEqual({
      status: 409,
      data: { code: "conflict", reason: "instructor_unavailable" },
    })
  })
})
