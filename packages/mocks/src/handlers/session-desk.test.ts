import type { Operation } from "@workspace/contracts/operation"
import {
  bookingsCancel,
  bookingsCreate,
  sessionCandidates,
  sessionsGet,
  type Session,
} from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

// The target's moment: Wednesday 4 November 2026, 14:20 at Moda.
const now = new Date("2026-11-04T11:20:00.000Z")
const origin = "http://studiom.test"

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

/** The session of Seans detayı: Arjantin tango teknik, Wednesday 14:30. */
function detailSession(): Session {
  const found = mock.db.sessions
    .findMany((q) =>
      q.where({ centerId: "ctr_t_moda", title: "Arjantin tango teknik" })
    )
    .find((s) => s.startsAt === "2026-11-04T11:30:00.000Z")
  if (!found) throw new Error("no detail session")
  return found
}

const short = (name: string) => {
  const [first = "", last = ""] = name.split(" ")
  return `${first} ${last.slice(0, 1)}.`
}

describe("Seans detayı (target `seans`)", () => {
  test("the target's participants, categories and cancelled booking", async () => {
    const detail = await ok(sessionsGet, { sessionId: detailSession().id })
    const placed = detail.roster.filter((e) => e.booking.status === "booked")
    expect(placed.map((e) => short(e.name))).toEqual([
      "Cem D.",
      "Selin A.",
      "Burak K.",
      "Merve T.",
      "Onur Ç.",
      "Derya S.",
      "Ece M.",
      "Nehir G.",
    ])
    expect(placed.map((e) => e.booking.role)).toEqual([
      "leader",
      "follower",
      "leader",
      "follower",
      "leader",
      "follower",
      "follower",
      "follower",
    ])
    expect(detail.session.options.roleCapacity).toEqual({
      leader: 3,
      follower: 9,
    })
    expect(detail.cancelled.map((e) => short(e.name))).toEqual(["Tolga Y."])
    expect(placed.find((e) => e.name === "Selin Aksoy")?.creditsLeft).toBe(5)
    expect(detail.attendance.startedAt).toBeNull()
  })

  test("three waiting, three outcomes, no running offer", async () => {
    const detail = await ok(sessionsGet, { sessionId: detailSession().id })
    const lines = detail.waitlist?.lines ?? []
    expect(lines.map((l) => l.status)).toEqual([
      "waiting",
      "waiting",
      "waiting",
      "accepted",
      "declined",
      "expired",
    ])
    expect(lines[0]?.name).toBe("Kerem Zorlu")
    expect(lines[0]?.debt?.amountMinor).toBe(45_000)
    expect(lines[3]?.name).toBe("Cem Demir")
    expect(lines[5]?.name).toBe("Emre Vural")
    expect(detail.waitlist?.offerMinutes).toBe(30)
  })

  test("the desk's candidates, with what stops each", async () => {
    const sessionId = detailSession().id
    const book = await ok(sessionCandidates, { sessionId, purpose: "book" })
    const byName = new Map(book.items.map((c) => [c.name, c]))
    expect(book.items[0]?.name).toBe("Tolga Yıldız")
    expect(byName.get("Kerem Zorlu")?.block).toBeNull()
    expect(byName.get("Kerem Zorlu")?.debt?.amountMinor).toBe(45_000)
    expect(byName.get("Aylin Polat")?.block).toEqual({
      reason: "inactive_member",
    })
    expect(byName.get("Emre Vural")?.block?.reason).toBe("package_expired")
    const wait = await ok(sessionCandidates, { sessionId, purpose: "waitlist" })
    expect(wait.items.map((c) => c.name)).not.toContain("Kerem Zorlu")
    expect(wait.items.find((c) => c.name === "Emre Vural")?.hold?.reason).toBe(
      "package_expired"
    )
  })

  test("a refused desk booking leaves the waiting place as it was", async () => {
    const sessionId = detailSession().id
    const before = await ok(sessionsGet, { sessionId })
    const kerem = before.waitlist?.lines.find((l) => l.name === "Kerem Zorlu")
    if (!kerem) throw new Error("no Kerem")
    // The Erkek places are full; without an over-capacity reason the booking is refused.
    const refused = await fetch(`${origin}${bookingsCreate.path}`, {
      method: "POST",
      body: JSON.stringify({
        sessionId,
        personId: kerem.personId,
        role: "leader",
      }),
    })
    expect(refused.status).toBe(409)
    const after = await ok(sessionsGet, { sessionId })
    expect(after.waitlist?.lines).toEqual(before.waitlist?.lines)
  })

  test("a booking past the category's places needs a reason and shows", async () => {
    const sessionId = detailSession().id
    const tolga = "per_t_tolga_yildiz"
    const over = { sessionId, personId: tolga, role: "leader" as const }
    const refused = await fetch(`${origin}${bookingsCreate.path}`, {
      method: "POST",
      body: JSON.stringify(over),
    })
    expect(refused.status).toBe(409)
    await ok(bookingsCreate, {
      ...over,
      overCapacity: { reason: "Eğitmen onayladı" },
    })
    const detail = await ok(sessionsGet, { sessionId })
    expect(
      detail.roster.find((e) => e.booking.personId === tolga)?.overCapacity
    ).toBe(true)
  })

  test("a cancelled place goes to the first waiting person as a timed offer", async () => {
    const sessionId = detailSession().id
    const before = await ok(sessionsGet, { sessionId })
    const cem = before.roster.find((e) => e.name === "Cem Demir")
    if (!cem) throw new Error("no Cem")
    await ok(bookingsCancel, { bookingId: cem.booking.id })
    const after = await ok(sessionsGet, { sessionId })
    const offered = after.waitlist?.lines.find((l) => l.status === "offered")
    expect(offered?.name).toBe("Kerem Zorlu")
    // Held for the policy's 30 minutes, but no longer than the session's start.
    expect(offered?.offer?.expiresAt).toBe("2026-11-04T11:30:00.000Z")
  })

  test("an offer that runs out unanswered ends as expired", async () => {
    const sessionId = detailSession().id
    mock.setNow(new Date("2026-11-04T11:30:30.000Z"))
    const detail = await ok(sessionsGet, { sessionId })
    const lines = detail.waitlist?.lines ?? []
    expect(lines.some((l) => l.status === "offered")).toBe(false)
    const kerem = lines.find((l) => l.name === "Kerem Zorlu")
    expect(kerem?.status).toBe("expired")
    expect(kerem?.resolvedAt).toBe("2026-11-04T11:30:00.000Z")
  })
})
