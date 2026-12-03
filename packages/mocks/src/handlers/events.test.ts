import type { Operation } from "@workspace/contracts/operation"
import { roomsList } from "@workspace/contracts/organization"
import {
  centerEventsList,
  eventAttendanceClose,
  eventAttendanceCorrect,
  eventAttendanceMark,
  eventAttendanceStart,
  eventCancel,
  eventCandidates,
  eventComplete,
  eventCreate,
  eventDetail,
  eventDutyVerify,
  eventPublish,
  eventRegister,
  eventRegistrationCancel,
  eventRegistrationPay,
  eventUpdate,
} from "@workspace/contracts/schedule"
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

  const detail = async (title: string) => {
    const event = (await listed()).find((e) => e.title === title)
    if (!event) throw new Error(`No event ${title}`)
    return ok(eventDetail, { eventId: event.id })
  }

  test("an event's desk: places with names and packages, its attendance", async () => {
    const salsa = await detail("Çarşamba Salsa Pratiği")
    expect(salsa.places.map((p) => [p.name, p.packageName, p.mark])).toEqual([
      ["Cem Demir", "Aylık sınırsız", null],
      ["Merve Tan", "Aylık sınırsız", null],
      ["Ece Mutlu", "Aylık sınırsız", null],
      ["Burak Kaya", "12 derslik paket", null],
      ["Derya Sönmez", "12 derslik paket", null],
      ["Nehir Gür", "12 derslik paket", null],
    ])
    expect(salsa.places[5]?.warning).toMatch(/^Uygunluk kaybı/)
    expect(salsa.attendance).toMatchObject({
      actualStart: null,
      closedAt: null,
      verifiedInstructorIds: [],
    })
    const halloween = await detail("Cadılar Bayramı Pratik Gecesi")
    expect(halloween.attendance).toMatchObject({
      actualStart: "21:10",
      reason: "Müzik sistemi geç kuruldu",
    })
    expect(halloween.attendance.closedAt).not.toBeNull()
    expect(halloween.attendance.verifiedInstructorIds).toEqual(
      halloween.event.instructorIds
    )
    expect(halloween.places.map((p) => p.mark)).toEqual([
      "attended",
      "attended",
      "no_show",
      "attended",
      "attended",
    ])
  })

  test("who can join: debt, a used up package and the practice's products", async () => {
    const { event } = await detail("Çarşamba Salsa Pratiği")
    const { items } = await ok(eventCandidates, { eventId: event.id })
    const of = (name: string) => items.find((c) => c.name === name)
    // Cem Demir himself is not offered; his second record (Kişileri birleştir) is another person.
    expect(items.find((c) => c.personId === "per_t_cem_demir")).toBeUndefined()
    // An open debt is a warning only (ADR-021, S24); his 8 lessons do not fit a practice.
    expect(of("Kerem Zorlu")).toMatchObject({
      debt: { amountMinor: 45_000, currency: "TRY" },
      block: { reason: "no_package" },
    })
    expect(of("Aylin Polat")?.block).toEqual({ reason: "inactive_member" })
    expect(of("Selin Aksoy")).toMatchObject({
      packageName: "8 derslik paket",
      block: { reason: "no_package" },
    })
    await refused(
      eventRegister,
      {
        eventId: event.id,
        personId: of("Selin Aksoy")?.personId ?? "",
        payment: null,
        method: null,
      },
      "no_package"
    )
  })

  test("an open debt does not stop a workshop place", async () => {
    const { event } = await detail("Tango Milonga Atölyesi")
    const { items } = await ok(eventCandidates, { eventId: event.id })
    const kerem = items.find((c) => c.name === "Kerem Zorlu")
    expect(kerem).toMatchObject({
      block: null,
      debt: { amountMinor: 45_000, currency: "TRY" },
    })
    const place = await ok(eventRegister, {
      eventId: event.id,
      personId: kerem?.personId ?? "",
      payment: "due",
      method: null,
    })
    expect(place).toMatchObject({ status: "active", payment: "due" })
  })

  test("a workshop place is paid now or owed, then paid or cancelled", async () => {
    const { event, places } = await detail("Tango Milonga Atölyesi")
    const selin = places.find((p) => p.name === "Selin Aksoy")
    if (!selin) throw new Error("No Selin")
    await refused(
      eventRegister,
      {
        eventId: event.id,
        personId: selin.personId,
        payment: "due",
        method: null,
      },
      "already_booked"
    )
    const cancelled = await ok(eventRegistrationCancel, {
      registrationId: selin.id,
      reason: "Üye vazgeçti",
    })
    expect(cancelled).toMatchObject({
      status: "cancelled",
      cancelReason: "Üye vazgeçti",
    })
    const { items } = await ok(eventCandidates, { eventId: event.id })
    expect(items.find((c) => c.personId === selin.personId)?.block).toBeNull()
    const place = await ok(eventRegister, {
      eventId: event.id,
      personId: selin.personId,
      payment: "due",
      method: null,
    })
    expect(place).toMatchObject({ payment: "due", method: null })
    expect(place.amount?.amountMinor).toBe(45_000)
    const paid = await ok(eventRegistrationPay, {
      registrationId: place.id,
      method: "card",
    })
    expect(paid).toMatchObject({ payment: "paid", method: "card" })
  })

  test("attendance starts on the day, closes when marked, then the event completes", async () => {
    const { event, places } = await detail("Çarşamba Salsa Pratiği")
    await refused(eventComplete, { eventId: event.id }, "attendance_not_closed")
    await refused(
      eventAttendanceStart,
      { eventId: event.id, actualStart: "20:10", reason: null },
      "reason_required"
    )
    const started = await ok(eventAttendanceStart, {
      eventId: event.id,
      actualStart: "20:10",
      reason: "Müzik sistemi geç kuruldu",
    })
    expect(started.actualStart).toBe("20:10")
    await refused(
      eventAttendanceClose,
      { eventId: event.id },
      "attendance_incomplete"
    )
    await Promise.all(
      places.map((place) =>
        ok(eventAttendanceMark, { registrationId: place.id, mark: "attended" })
      )
    )
    const closed = await ok(eventAttendanceClose, { eventId: event.id })
    expect(closed.closedAt).not.toBeNull()
    const [first] = places
    const corrected = await ok(eventAttendanceCorrect, {
      eventId: event.id,
      actualStart: "20:15",
      reason: "Saat yanlış yazılmıştı",
      marks: [{ registrationId: first?.id ?? "", mark: "no_show" }],
    })
    expect(corrected).toMatchObject({
      actualStart: "20:15",
      reason: "Saat yanlış yazılmıştı",
    })
    const verified = await ok(eventDutyVerify, {
      eventId: event.id,
      instructorId: event.instructorIds[0] ?? "",
    })
    expect(verified.verifiedInstructorIds).toEqual(event.instructorIds)
    const done = await ok(eventComplete, { eventId: event.id })
    expect(done.status).toBe("done")
    expect((await detail("Çarşamba Salsa Pratiği")).places[0]?.mark).toBe(
      "no_show"
    )
  })

  test("a later event's attendance waits for its day; owed fees stop completing", async () => {
    const { event } = await detail("Tango Milonga Atölyesi")
    await refused(
      eventAttendanceStart,
      { eventId: event.id, actualStart: "14:00", reason: null },
      "attendance_not_open"
    )
    await refused(eventComplete, { eventId: event.id }, "in_past")
  })

  test("a draft is changed and published; cancelling ends every place", async () => {
    const picnic = await detail("Açık Hava Dans Pikniği")
    const changed = await ok(eventUpdate, {
      eventId: picnic.event.id,
      title: "Açık Hava Dans Şenliği",
      kind: picnic.event.kind,
      startsAt: picnic.event.startsAt,
      endsAt: picnic.event.endsAt,
      roomId: null,
      capacity: null,
      fee: picnic.event.fee,
      templateIds: [],
      instructorIds: picnic.event.instructorIds,
      documentId: null,
    })
    expect(changed.title).toBe("Açık Hava Dans Şenliği")
    const published = await ok(eventPublish, { eventId: picnic.event.id })
    expect(published.status).toBe("published")

    const tango = await detail("Tango Milonga Atölyesi")
    const cancelled = await ok(eventCancel, {
      eventId: tango.event.id,
      reason: "Eğitmen müsait değil",
    })
    expect(cancelled).toMatchObject({
      status: "cancelled",
      cancelReason: "Eğitmen müsait değil",
    })
    const after = await detail("Tango Milonga Atölyesi")
    expect(after.places.every((p) => p.status === "cancelled")).toBe(true)
  })
})
