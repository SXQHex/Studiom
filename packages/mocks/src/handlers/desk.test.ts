import {
  inboxList,
  inboxUpdate,
  privateRequestRespond,
  privateRequestsList,
  waitlistOfferCreate,
  waitlistsList,
} from "@workspace/contracts/desk"
import type { Operation } from "@workspace/contracts/operation"
import { sessionsCreate, sessionsList } from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

// A fixed Monday morning in Istanbul, so every run sees the same desk.
const now = new Date("2026-11-30T06:00:00.000Z")
const hour = 3_600_000
const origin = "http://studiom.test"
const pro = "ctr_pro_kadikoy"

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

describe("private requests (target `talepler`)", () => {
  const moda = "ctr_t_moda"
  const named = async (name: string, status: string) => {
    const { items } = await ok(privateRequestsList, { centerId: moda })
    const found = items.find(
      (r) => r.personName === name && r.status === status
    )
    if (!found) throw new Error(`no ${status} request of ${name}`)
    return found
  }

  test("the target's requests in its order, with what stops each", async () => {
    const { items } = await ok(privateRequestsList, { centerId: moda })
    expect(items.map((r) => [r.personName, r.status])).toEqual([
      ["Selin Aksoy", "pending"],
      ["Derya Sönmez", "pending"],
      ["Kerem Zorlu", "pending"],
      ["Merve Tan", "proposed"],
      ["Cem Demir", "accepted"],
      ["Nehir Gür", "declined"],
      ["Selin Aksoy", "proposed"],
      ["Selin Aksoy", "accepted"],
      ["Tolga Yıldız", "withdrawn"],
    ])
    const [selin, derya, kerem] = items
    expect(selin?.check).toMatchObject({
      instructor: { available: true, hours: { from: "10:00", to: "18:00" } },
      debt: null,
      documents: [],
      credits: { left: 5 },
    })
    expect(selin?.check.roomId).not.toBeNull()
    expect(derya?.check.instructor.available).toBe(false)
    expect(kerem?.check.debt?.amountMinor).toBe(45_000)
    expect(kerem?.check.documents).toEqual(["Kayıt ve katılım şartları v3"])
    expect(items[5]?.reason).toBe("Eğitmen o gün izinli.")
    expect(items[8]?.withdrawnBy).toBe("member")
    expect(items[4]?.sessionId).not.toBeNull()
    expect(selin?.check.refusal).toBeNull()
  })

  test("an accepted request keeps its teacher free and its own room", async () => {
    const cem = await named("Cem Demir", "accepted")
    expect(cem.check.instructor.available).toBe(true)
    expect(cem.check.roomId).toBe(cem.roomId)
    expect(cem.check.refusal).toBeNull()
  })

  test("a package that cannot pay the lesson stops it on the sheet too", async () => {
    const pending = await named("Derya Sönmez", "pending")
    const paying = mock.db.packages.findMany((q) =>
      q.where({ personId: pending.personId })
    )
    await Promise.all(
      paying.map((p) =>
        mock.db.packages.update((q) => q.where({ id: p.id }), {
          data(draft) {
            draft.creditsUsed = draft.creditsTotal ?? draft.creditsUsed
          },
        })
      )
    )
    const again = await named("Derya Sönmez", "pending")
    expect(again.check.credits).toMatchObject({ left: 0 })
    expect(again.check.refusal).not.toBeNull()
  })

  test("accepting makes the lesson and books the member, once", async () => {
    const pending = await named("Selin Aksoy", "pending")
    const accepted = await ok(privateRequestRespond, {
      requestId: pending.id,
      action: "accept",
    })
    expect(accepted.status).toBe("accepted")
    expect(accepted.roomId).toBe(pending.check.roomId)
    const sessionId = accepted.sessionId ?? ""
    const lesson = mock.db.sessions.findFirst((q) => q.where({ id: sessionId }))
    expect(lesson).toMatchObject({
      title: "Özel ders",
      startsAt: pending.startsAt,
      capacity: 1,
    })
    expect(
      mock.db.bookings.findFirst((q) => q.where({ sessionId }))
    ).toMatchObject({ personId: pending.personId, status: "booked" })
    // Its own lesson does not make the teacher busy or move it to another room.
    const { items } = await ok(privateRequestsList, { centerId: moda })
    const after = items.find((r) => r.id === accepted.id)
    expect(after?.check.instructor.available).toBe(true)
    expect(after?.check.roomId).toBe(accepted.roomId)
    await refused(
      privateRequestRespond,
      { requestId: pending.id, action: "decline", reason: "Dolu" },
      "request_closed"
    )
  })

  test("a teacher outside their hours or a document to accept stops the lesson", async () => {
    const derya = await named("Derya Sönmez", "pending")
    await refused(
      privateRequestRespond,
      { requestId: derya.id, action: "accept" },
      "instructor_unavailable"
    )
    const kerem = await named("Kerem Zorlu", "pending")
    await refused(
      privateRequestRespond,
      { requestId: kerem.id, action: "accept" },
      "documents_pending"
    )
  })

  test("another time is proposed with two days to answer; a decline keeps its reason", async () => {
    const derya = await named("Derya Sönmez", "pending")
    const startsAt = new Date(now.getTime() + 72 * hour).toISOString()
    const proposed = await ok(privateRequestRespond, {
      requestId: derya.id,
      action: "propose",
      startsAt,
      message: "Öğleden sonra uygun",
    })
    expect(proposed).toMatchObject({
      status: "proposed",
      proposal: {
        startsAt,
        answerBy: new Date(now.getTime() + 48 * hour).toISOString(),
        message: "Öğleden sonra uygun",
      },
    })
    const kerem = await named("Kerem Zorlu", "pending")
    await refused(
      privateRequestRespond,
      {
        requestId: kerem.id,
        action: "propose",
        startsAt: new Date(now.getTime() - hour).toISOString(),
      },
      "in_past"
    )
    const declined = await ok(privateRequestRespond, {
      requestId: kerem.id,
      action: "decline",
      reason: "Eğitmen izinde",
    })
    expect(declined).toMatchObject({
      status: "declined",
      reason: "Eğitmen izinde",
    })
  })

  test("other centers keep their generated requests", async () => {
    const { items } = await ok(privateRequestsList, { centerId: pro })
    expect(items.map((r) => r.status).toSorted()).toEqual([
      "declined",
      "pending",
      "pending",
      "proposed",
    ])
  })
})

describe("waitlists", () => {
  test("a waitlisted booking gets an offer that ends by the session start", async () => {
    const { items } = await ok(waitlistsList, { centerId: pro })
    const waiting = items.find((e) => e.offer === null)
    if (!waiting) throw new Error("nothing seeded")
    const offer = await ok(waitlistOfferCreate, {
      bookingId: waiting.booking.id,
      hours: 6,
    })
    const ends = Math.min(
      now.getTime() + 6 * hour,
      Date.parse(waiting.session.startsAt)
    )
    expect(Date.parse(offer.expiresAt)).toBe(ends)
    const again = await ok(waitlistsList, { centerId: pro })
    expect(
      again.items.find((e) => e.booking.id === waiting.booking.id)?.offer
    ).toEqual(offer)
  })

  test("a booking that holds a place is not offered one", async () => {
    const booked = mock.db.bookings.findFirst((q) =>
      q.where({ status: "booked" })
    )
    if (!booked) throw new Error("nothing seeded")
    await refused(
      waitlistOfferCreate,
      { bookingId: booked.id, hours: 2 },
      "not_waitlisted"
    )
  })
})

describe("inbox", () => {
  test("reading and archiving move a message between the folders", async () => {
    const inbox = await ok(inboxList, { centerId: pro, folder: "inbox" })
    const archive = await ok(inboxList, { centerId: pro, folder: "archive" })
    expect(inbox.items.length).toBeGreaterThan(0)
    expect(archive.items.every((m) => m.archivedAt !== null)).toBe(true)
    const message = inbox.items.find((m) => m.readAt === null)
    if (!message) throw new Error("nothing seeded")

    const read = await ok(inboxUpdate, { messageId: message.id, read: true })
    expect(read.readAt).toBe(now.toISOString())
    await ok(inboxUpdate, { messageId: message.id, archived: true })
    const after = await ok(inboxList, { centerId: pro, folder: "archive" })
    expect(after.items.map((m) => m.id)).toContain(message.id)
  })
})

describe("creating sessions", () => {
  test("a weekly series opens one session a week with a shared series id", async () => {
    const { items } = await ok(sessionsList, {
      centerId: pro,
      from: now.toISOString(),
      to: new Date(now.getTime() + 14 * 24 * hour).toISOString(),
    })
    const model = items.find((s) => s.status === "scheduled")
    if (!model) throw new Error("nothing seeded")
    const draft = {
      centerId: pro,
      disciplineId: model.disciplineId,
      roomId: model.roomId,
      instructorId: model.instructorId,
      date: "2027-01-04",
      startTime: "07:00",
      durationMinutes: 45,
      capacity: model.capacity,
      level: "all" as const,
      options: model.options,
      weeks: 3,
    }
    const created = await ok(sessionsCreate, draft)
    expect(created.items.map((s) => s.startsAt)).toEqual([
      "2027-01-04T04:00:00.000Z",
      "2027-01-11T04:00:00.000Z",
      "2027-01-18T04:00:00.000Z",
    ])
    expect(new Set(created.items.map((s) => s.seriesId)).size).toBe(1)
    expect(created.items[0]?.seriesId).not.toBeNull()
    // The same room at the same time is taken now.
    await refused(sessionsCreate, { ...draft, weeks: 1 }, "room_busy")
    await refused(
      sessionsCreate,
      { ...draft, date: "2026-11-23", weeks: 1 },
      "in_past"
    )
  })
})
