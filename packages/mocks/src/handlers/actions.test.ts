import { peopleList } from "@workspace/contracts/person"
import { peopleInvite, peopleInviteResend } from "@workspace/contracts/profile"
import {
  attendanceClose,
  attendanceCorrect,
  attendanceSet,
  attendanceStart,
  bookingsCancel,
  bookingsCreate,
  seriesJoin,
  seriesPreview,
  sessionsCancel,
  sessionsCreate,
  sessionsGet,
  sessionsUpdate,
  type Session,
} from "@workspace/contracts/schedule"
import type { Operation } from "@workspace/contracts/operation"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"
import { sessionDay } from "../rules/booking"
import { seriesHorizonWeeks } from "../rules/schedule"

// A fixed Monday morning in Istanbul, so every run sees the same schedule.
const now = new Date("2026-11-30T06:00:00.000Z")
const hour = 3_600_000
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

/** Calls an operation that must succeed and parses its answer. */
async function ok<Request extends z.ZodType, Response extends z.ZodType>(
  op: Operation<Request, Response>,
  body: z.input<Request>
): Promise<z.output<Response>> {
  const result = await post(op, body)
  expect(result, JSON.stringify(result.data)).toMatchObject({ status: 200 })
  return op.response.parse(result.data)
}

/** Calls an operation that a business rule must refuse. */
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

const pro = "ctr_pro_kadikoy"

/** Upcoming Pro sessions of one discipline, the soonest first. */
function upcoming(disciplineId: string): Session[] {
  return mock.db.sessions.findMany(
    (q) =>
      q.where({
        centerId: pro,
        disciplineId,
        status: "scheduled",
        startsAt: (startsAt) =>
          Date.parse(startsAt) > now.getTime() + 24 * hour,
      }),
    { orderBy: { startsAt: "asc" } }
  )
}

function first<Item>(items: readonly Item[]): Item {
  const [item] = items
  if (item === undefined) throw new Error("nothing seeded")
  return item
}

/** A member with a package that pays for the session and no booking in it, signed in. */
async function freeMember(session: Session) {
  const booked = new Set(
    mock.db.bookings
      .findMany((q) => q.where({ sessionId: session.id }))
      .map((b) => b.personId)
  )
  const day = sessionDay(session.startsAt, "Europe/Istanbul")
  const pkg = first(
    mock.db.packages
      .findMany((q) => q.where({ centerId: pro, status: "active" }))
      .filter(
        (p) =>
          !booked.has(p.personId) &&
          day >= p.startsOn &&
          day < p.expiresOn &&
          (p.creditsTotal === null || p.creditsUsed < p.creditsTotal) &&
          mock.db.packageTemplates
            .findFirst((q) => q.where({ id: p.templateId }))
            ?.disciplineIds.includes(session.disciplineId) === true
      )
  )
  mock.signIn(pkg.personId)
  const detail = await ok(sessionsGet, { sessionId: session.id })
  if (!detail.viewer) throw new Error("not a member")
  return { personId: pkg.personId, eligibility: detail.viewer.eligibility }
}

const creditsUsed = (packageId: string) =>
  mock.db.packages.findFirst((q) => q.where({ id: packageId }))?.creditsUsed

/** Makes room in a session so a booking test does not depend on how full the seed is. */
function emptySession(session: Session) {
  mock.db.bookings.deleteMany((q) => q.where({ sessionId: session.id }))
}

/** A booked participant of a Pro session that has just started. */
async function started() {
  // Earlier tests empty some sessions, so take one that still has a booking.
  const booked = upcoming("dis_pro_reformer").flatMap((session) =>
    mock.db.bookings
      .findMany((q) => q.where({ sessionId: session.id, status: "booked" }))
      .map((booking) => ({ session, booking }))
  )
  const { session, booking } = first(booked)
  mock.signIn(session.instructorId)
  return { session, booking }
}

const timeAt = (session: Session) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(session.startsAt))

const seriesOf = (seriesId: string | null) =>
  mock.db.sessions.findMany((q) => q.where({ seriesId }), {
    orderBy: { startsAt: "asc" },
  })

const debtor = () => {
  const debt = first(mock.db.debts.findMany((q) => q.where({ centerId: pro })))
  return debt.personId
}

describe("booking", () => {
  test("a member books a seat, draws a credit and gets it back in time", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const { personId, eligibility } = await freeMember(session)
    const packageId = first(eligibility.packageIds)
    const before = creditsUsed(packageId) ?? 0

    await refused(
      bookingsCreate,
      { sessionId: session.id, personId },
      "seat_required"
    )
    const booking = await ok(bookingsCreate, {
      sessionId: session.id,
      personId,
      seat: "R2",
    })
    expect(booking).toMatchObject({ status: "booked", seat: "R2", packageId })
    expect(creditsUsed(packageId)).toBe(before + 1)
    await refused(
      bookingsCreate,
      { sessionId: session.id, personId, seat: "R3" },
      "already_booked"
    )

    const cancelled = await ok(bookingsCancel, { bookingId: booking.id })
    expect(cancelled.status).toBe("cancelled")
    expect(creditsUsed(packageId)).toBe(before)
  })

  test("cancelling after the free window keeps the credit used", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const { personId, eligibility } = await freeMember(session)
    const packageId = first(eligibility.packageIds)
    const booking = await ok(bookingsCreate, {
      sessionId: session.id,
      personId,
      seat: "R1",
    })
    const used = creditsUsed(packageId)
    // Reformer packages cancel free until 12 hours before.
    mock.setNow(new Date(Date.parse(session.startsAt) - 11 * hour))
    const cancelled = await ok(bookingsCancel, { bookingId: booking.id })
    expect(cancelled.status).toBe("late_cancelled")
    expect(creditsUsed(packageId)).toBe(used)
    await refused(bookingsCancel, { bookingId: booking.id }, "not_cancellable")
  })

  test("a taken seat and an unknown seat are refused", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const one = await freeMember(session)
    await ok(bookingsCreate, {
      sessionId: session.id,
      personId: one.personId,
      seat: "R1",
    })
    const two = await freeMember(session)
    const body = { sessionId: session.id, personId: two.personId }
    await refused(bookingsCreate, { ...body, seat: "R1" }, "seat_taken")
    await refused(bookingsCreate, { ...body, seat: "R99" }, "invalid_seat")
  })

  test("a full session offers the waiting list", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    await mock.db.sessions.update((q) => q.where({ id: session.id }), {
      data(draft) {
        draft.capacity = 1
      },
    })
    const one = await freeMember(session)
    await ok(bookingsCreate, {
      sessionId: session.id,
      personId: one.personId,
      seat: "R1",
    })
    const two = await freeMember(session)
    expect(two.eligibility).toMatchObject({
      allowed: false,
      reason: "full",
      canWaitlist: true,
    })
    const used = creditsUsed(first(two.eligibility.packageIds))
    const waiting = await ok(bookingsCreate, {
      sessionId: session.id,
      personId: two.personId,
      waitlist: true,
    })
    expect(waiting).toMatchObject({ status: "waitlisted", seat: null })
    // Waiting reserves no credit, and leaving costs nothing.
    expect(creditsUsed(first(two.eligibility.packageIds))).toBe(used)
    const left = await ok(bookingsCancel, { bookingId: waiting.id })
    expect(left.status).toBe("cancelled")
  })

  test("each role has its own hand-set number of places", async () => {
    const session = first(upcoming("dis_pro_bachata"))
    emptySession(session)
    mock.signIn("per_mert")
    await refused(
      sessionsUpdate,
      {
        sessionId: session.id,
        scope: "this",
        changes: { roleCapacity: { leader: 99, follower: 1 } },
      },
      "invalid_role_capacity"
    )
    await ok(sessionsUpdate, {
      sessionId: session.id,
      scope: "this",
      changes: { roleCapacity: { leader: 1, follower: 3 } },
    })
    const one = await freeMember(session)
    const body = { sessionId: session.id, personId: one.personId }
    await refused(bookingsCreate, body, "role_required")
    await ok(bookingsCreate, { ...body, role: "leader" })
    const two = await freeMember(session)
    const second = { sessionId: session.id, personId: two.personId }
    await refused(bookingsCreate, { ...second, role: "leader" }, "role_full")
    await ok(bookingsCreate, { ...second, role: "follower" })
  })

  test("a series is joined as a whole, never one session at a time", async () => {
    const [session] = upcoming("dis_pro_salsa")
    if (!session) throw new Error("no salsa")
    const series = mock.db.sessions.findMany((q) =>
      q.where({
        seriesId: session.seriesId,
        startsAt: (startsAt) => Date.parse(startsAt) > now.getTime(),
      })
    )
    for (const each of series) emptySession(each)
    // Give one member a package that covers the whole series.
    const member = first(
      mock.db.packages.findMany((q) =>
        q.where({ templateId: "tpl_pro_dance8", status: "active" })
      )
    )
    await mock.db.packages.update((q) => q.where({ id: member.id }), {
      data(draft) {
        draft.creditsTotal = 100
        draft.expiresOn = "2027-03-01"
      },
    })
    mock.signIn(member.personId)
    const body = {
      sessionId: session.id,
      personId: member.personId,
      packageId: member.id,
      role: "leader" as const,
    }
    // A single session of a course is open to anyone with a place (ADR-021).
    await ok(bookingsCreate, body)
    // Bookings of earlier sessions would count as "already booked".
    mock.db.bookings.deleteMany((q) => q.where({ personId: member.personId }))
    const before = creditsUsed(member.id) ?? 0
    const joined = await ok(seriesJoin, body)
    expect(joined.items.length).toBeGreaterThan(1)
    expect(creditsUsed(member.id)).toBe(before + joined.items.length)
  })

  test("full course sessions are listed and need a confirmation", async () => {
    const targets = mock.db.sessions.findMany(
      (q) =>
        q.where({
          centerId: pro,
          disciplineId: "dis_pro_tango",
          status: "scheduled",
          startsAt: (startsAt) => Date.parse(startsAt) > now.getTime(),
        }),
      { orderBy: { startsAt: "asc" } }
    )
    for (const each of targets) emptySession(each)
    const [session, crowded] = targets
    if (!session || !crowded) throw new Error("no tango course")
    await mock.db.sessions.update((q) => q.where({ id: crowded.id }), {
      data(draft) {
        draft.capacity = 1
        draft.options.roleCapacity = { leader: 1, follower: 1 }
      },
    })
    // One single booking already takes the only place of that evening.
    const single = await freeMember(crowded)
    await mock.db.bookings.create({
      id: "bkg_test_single",
      sessionId: crowded.id,
      personId: single.personId,
      packageId: first(single.eligibility.packageIds),
      status: "booked",
      role: "follower",
      seat: null,
      isMakeup: false,
      priority: false,
      attendanceTakenBy: null,
      createdAt: now.toISOString(),
    })
    const member = first(
      mock.db.packages.findMany((q) =>
        q.where({
          centerId: pro,
          templateId: "tpl_pro_dance8",
          personId: (id) => id !== single.personId,
        })
      )
    )
    await mock.db.packages.update((q) => q.where({ id: member.id }), {
      data(draft) {
        draft.status = "active"
        draft.creditsTotal = 100
        draft.expiresOn = "2027-03-01"
      },
    })
    mock.db.bookings.deleteMany((q) => q.where({ personId: member.personId }))
    const body = {
      sessionId: session.id,
      personId: member.personId,
      packageId: member.id,
      role: "leader" as const,
    }

    mock.signIn(member.personId)
    const preview = await ok(seriesPreview, body)
    expect(preview.fullSessions.map((s) => s.id)).toEqual([crowded.id])
    await refused(seriesJoin, body, "full")
    const joined = await ok(seriesJoin, { ...body, confirmFull: true })
    expect(joined.items.every((b) => b.priority)).toBe(true)
    const over = await ok(sessionsGet, { sessionId: crowded.id })
    expect(over.capacityWarning).toEqual({ places: 1, leader: 0, follower: 0 })

    // An overbooked session can still move, and more places resolve the warning.
    await ok(sessionsUpdate, {
      sessionId: crowded.id,
      scope: "this",
      changes: { startTime: "20:30" },
    })
    await ok(sessionsUpdate, {
      sessionId: crowded.id,
      scope: "this",
      changes: { capacity: 2 },
    })
    expect(
      (await ok(sessionsGet, { sessionId: crowded.id })).capacityWarning
    ).toBeNull()
  })

  test("a cancelled single booking resolves the warning by itself", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const one = await freeMember(session)
    const booking = await ok(bookingsCreate, {
      sessionId: session.id,
      personId: one.personId,
      seat: "R1",
    })
    await mock.db.sessions.update((q) => q.where({ id: session.id }), {
      data(draft) {
        draft.capacity = 1
      },
    })
    await mock.db.bookings.create({
      ...booking,
      id: "bkg_test_priority",
      personId: "per_ece",
      seat: null,
      priority: true,
    })
    mock.signIn(one.personId)
    const before = await ok(sessionsGet, { sessionId: session.id })
    expect(before.capacityWarning?.places).toBe(1)
    await ok(bookingsCancel, { bookingId: booking.id })
    const after = await ok(sessionsGet, { sessionId: session.id })
    expect(after.capacityWarning).toBeNull()
  })

  test("a sold package follows the template version it was sold with", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const { personId, eligibility } = await freeMember(session)
    const packageId = first(eligibility.packageIds)
    // A newer version that no longer covers reformer does not touch the sale.
    const sold = first(
      mock.db.packageTemplates.findMany((q) =>
        q.where({ id: "tpl_pro_reformer10" })
      )
    )
    await mock.db.packageTemplates.create({
      ...sold,
      version: 2,
      disciplineIds: ["dis_pro_salsa"],
    })
    await mock.db.packages.update((q) => q.where({ id: packageId }), {
      data(draft) {
        draft.templateVersion = 2
      },
    })
    const newer = await ok(sessionsGet, { sessionId: session.id })
    expect(newer.viewer?.eligibility.packageIds).not.toContain(packageId)
    await mock.db.packages.update((q) => q.where({ id: packageId }), {
      data(draft) {
        draft.templateVersion = 1
      },
    })
    await ok(bookingsCreate, {
      sessionId: session.id,
      personId,
      seat: "R1",
    })
  })

  test("a package that ran out is refused as out of credits", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    emptySession(session)
    const { personId } = await freeMember(session)
    await mock.db.packages.updateMany((q) => q.where({ personId }), {
      data(draft) {
        draft.creditsTotal = draft.creditsUsed || 1
        draft.creditsUsed = draft.creditsTotal
        draft.status = "used_up"
      },
    })
    await refused(
      bookingsCreate,
      { sessionId: session.id, personId, seat: "R1" },
      "no_credits"
    )
  })
})

describe("closed sessions", () => {
  test("a closed course session takes a booking only with a reason", async () => {
    const closed = first(
      mock.db.sessions.findMany(
        (q) => q.where({ centerId: pro, sales: "closed", status: "scheduled" }),
        { orderBy: { startsAt: "asc" } }
      )
    )
    emptySession(closed)
    const { personId } = await freeMember(closed)
    const body = { sessionId: closed.id, personId, role: "leader" as const }
    await refused(bookingsCreate, body, "session_closed")
    const booking = await ok(bookingsCreate, {
      ...body,
      reason: "Yer ayrıldı",
    })
    expect(booking.status).toBe("booked")
  })
})

describe("attendance", () => {
  test("presence opens at the start and records who took it", async () => {
    const { session, booking } = await started()
    const mark = { bookingId: booking.id, status: "attended" as const }
    await refused(attendanceSet, mark, "attendance_not_open")
    mock.setNow(new Date(session.startsAt))
    const marked = await ok(attendanceSet, mark)
    expect(marked.attendanceTakenBy).toBe(session.instructorId)
    const absent = await ok(attendanceSet, { ...mark, status: "no_show" })
    expect(absent.status).toBe("no_show")
    const undone = await ok(attendanceSet, { ...mark, status: "booked" })
    expect(undone.attendanceTakenBy).toBeNull()
  })

  test("started by hand, closed when every place is marked, corrected with a reason", async () => {
    const { session, booking } = await started()
    const mark = { bookingId: booking.id, status: "attended" as const }
    const opened = await ok(attendanceStart, { sessionId: session.id })
    expect(opened.startedBy).toBe("teacher")
    await ok(attendanceSet, mark)
    const others = mock.db.bookings.findMany((q) =>
      q.where({ sessionId: session.id, status: "booked" })
    )
    if (others.length > 0)
      await refused(
        attendanceClose,
        { sessionId: session.id },
        "attendance_incomplete"
      )
    await Promise.all(
      others.map((other) =>
        ok(attendanceSet, { bookingId: other.id, status: "no_show" })
      )
    )
    const closed = await ok(attendanceClose, { sessionId: session.id })
    expect(closed.closedBy).toBe("teacher")
    await refused(attendanceSet, mark, "attendance_closed")
    const correction = {
      sessionId: session.id,
      marks: [{ bookingId: booking.id, status: "no_show" as const }],
      reason: "Üye gelmemişti",
    }
    // Only a manager corrects a closed attendance (ADR-021): not the teacher, not staff.
    expect((await post(attendanceCorrect, correction)).status).toBe(403)
    const staff = mock.db.bindings.findFirst((q) =>
      q.where({ scope: "center", centerId: session.centerId, role: "staff" })
    )
    if (!staff) throw new Error("no staff in the center")
    mock.signIn(staff.personId)
    expect((await post(attendanceCorrect, correction)).status).toBe(403)
    mock.signIn("per_mert")
    const corrected = await ok(attendanceCorrect, correction)
    expect(corrected.correction?.reason).toBe("Üye gelmemişti")
    const detail = await ok(sessionsGet, { sessionId: session.id })
    expect(detail.attendance.closedAt).not.toBeNull()
    expect(
      detail.roster.find((e) => e.booking.id === booking.id)?.booking.status
    ).toBe("no_show")
  })
})

describe("recurrence editing", () => {
  test("only this session changes and stays in its series", async () => {
    const [, session] = upcoming("dis_pro_tango")
    if (!session) throw new Error("no tango")
    const { items } = await ok(sessionsUpdate, {
      sessionId: session.id,
      scope: "this",
      changes: { startTime: "21:00" },
    })
    expect(items).toHaveLength(1)
    expect(items[0]?.seriesId).toBe(session.seriesId)
    expect(items.map(timeAt)).toEqual(["21:00"])
  })

  test("this and following splits the series and leaves the earlier part", async () => {
    const [, , session] = upcoming("dis_pro_salsa")
    if (!session) throw new Error("no salsa")
    const before = seriesOf(session.seriesId).filter(
      (s) => s.startsAt < session.startsAt
    )
    const { items } = await ok(sessionsUpdate, {
      sessionId: session.id,
      scope: "following",
      changes: { durationMinutes: 75 },
    })
    const moved = items.filter((s) => s.seriesId !== session.seriesId)
    expect(moved.length).toBeGreaterThan(1)
    expect(new Set(moved.map((s) => s.seriesId)).size).toBe(1)
    // The earlier part keeps its values and now ends with its own last session.
    const lastDay = sessionDay(before.at(-1)?.startsAt ?? "", "Europe/Istanbul")
    expect(seriesOf(session.seriesId)).toEqual(
      before.map((s) => Object.assign({}, s, { seriesEndsOn: lastDay }))
    )
  })

  test("a series with no end is made a rolling window ahead", async () => {
    const [model] = upcoming("dis_pro_salsa")
    if (!model) throw new Error("no salsa")
    const day = new Date(Date.parse(model.startsAt) + 7 * 24 * hour)
      .toISOString()
      .slice(0, 10)
    const { items } = await ok(sessionsCreate, {
      centerId: model.centerId,
      disciplineId: model.disciplineId,
      title: null,
      roomId: model.roomId,
      instructorId: model.instructorId,
      assistantIds: [],
      date: day,
      startTime: "07:00",
      durationMinutes: 45,
      capacity: model.capacity,
      level: model.level,
      options: model.options,
      weeks: null,
    })
    expect(items).toHaveLength(seriesHorizonWeeks)
    expect(items.every((s) => s.seriesEndsOn === null)).toBe(true)
  })

  test("a new date moves every session in scope by the same days", async () => {
    const [session] = upcoming("dis_pro_tango")
    if (!session) throw new Error("no tango")
    const day = sessionDay(session.startsAt, "Europe/Istanbul")
    const nextDay = new Date(Date.parse(`${day}T00:00:00Z`) + 24 * hour)
      .toISOString()
      .slice(0, 10)
    const { items } = await ok(sessionsUpdate, {
      sessionId: session.id,
      scope: "all",
      changes: { date: nextDay },
    })
    for (const changed of items) {
      expect([3, 5]).toContain(new Date(changed.startsAt).getUTCDay())
    }
  })

  test("clashes, room limits and the past are refused", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    const change = { sessionId: session.id, scope: "this" as const }
    await refused(
      sessionsUpdate,
      { ...change, changes: { capacity: 30 } },
      "over_room_limit"
    )
    await refused(
      sessionsUpdate,
      { ...change, changes: { roomId: "room_pro_a" } },
      "invalid_room"
    )
    await refused(
      sessionsUpdate,
      { ...change, changes: { date: "2026-11-01" } },
      "in_past"
    )
    const salsa = first(upcoming("dis_pro_salsa"))
    await refused(
      sessionsUpdate,
      {
        sessionId: first(upcoming("dis_pro_bachata")).id,
        scope: "this",
        changes: {
          date: sessionDay(salsa.startsAt, "Europe/Istanbul"),
          startTime: "18:30",
          roomId: salsa.roomId,
        },
      },
      "room_busy"
    )
  })

  test("cancelling a session releases its bookings and returns credits", async () => {
    const session = upcoming("dis_pro_reformer")[2]
    if (!session) throw new Error("no reformer")
    const booking = first(
      mock.db.bookings.findMany((q) =>
        q.where({ sessionId: session.id, status: "booked" })
      )
    )
    const used = creditsUsed(booking.packageId ?? "") ?? 0
    const { items } = await ok(sessionsCancel, {
      sessionId: session.id,
      scope: "this",
      reason: "Eğitim günü",
    })
    expect(items[0]).toMatchObject({
      status: "cancelled",
      cancelReason: "Eğitim günü",
    })
    expect(creditsUsed(booking.packageId ?? "")).toBe(used - 1)
    expect(
      mock.db.bookings.findMany((q) =>
        q.where({ sessionId: session.id, status: "booked" })
      )
    ).toEqual([])
  })

  test("assistants need a teaching binding at the center", async () => {
    const session = first(upcoming("dis_pro_reformer"))
    await refused(
      sessionsUpdate,
      {
        sessionId: session.id,
        scope: "this",
        changes: { assistantIds: ["per_ayse"] },
      },
      "invalid_assistant"
    )
  })

  test("a teacher cannot be in two centers at once", async () => {
    // Elif teaches at Moda; Bostancı gets a session of its own on another day.
    const here = first(
      mock.db.sessions.findMany(
        (q) =>
          q.where({
            centerId: "ctr_t_moda",
            disciplineId: "dis_t_salsa",
            status: "scheduled",
            startsAt: (startsAt) => startsAt > "2026-12-02",
          }),
        { orderBy: { startsAt: "asc" } }
      )
    )
    const there = await mock.db.sessions.create({
      ...here,
      id: "ses_test_bostanci",
      centerId: "ctr_t_bostanci",
      roomId: "room_t_bostanci_salona",
      seriesId: null,
      startsAt: new Date(Date.parse(here.startsAt) + 86_400_000).toISOString(),
      endsAt: new Date(Date.parse(here.endsAt) + 86_400_000).toISOString(),
    })
    await mock.db.bindings.create({
      id: "bnd_test_elif",
      personId: here.instructorId,
      status: "active",
      createdAt: now.toISOString(),
      scope: "instructor",
      organizationId: "org_business",
      centerId: "ctr_t_bostanci",
      role: "instructor",
    })
    mock.signIn("per_t_mehmet_kara")
    await refused(
      sessionsUpdate,
      {
        sessionId: there.id,
        scope: "this",
        changes: {
          date: sessionDay(here.startsAt, "Europe/Istanbul"),
          startTime: new Intl.DateTimeFormat("en-GB", {
            timeZone: "Europe/Istanbul",
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(here.startsAt)),
          instructorId: here.instructorId,
        },
      },
      "instructor_busy"
    )
  })
})

describe("people", () => {
  test("an invitation creates an invited member that the list can filter", async () => {
    const body = {
      centerId: pro,
      firstName: "Defne",
      lastName: "Aral",
      email: "defne.aral@example.com",
    }
    const { person, binding } = await ok(peopleInvite, body)
    expect(person.accountStatus).toBe("invited")
    expect(binding.status).toBe("invited")
    await refused(peopleInvite, body, "already_member")
    const invited = await ok(peopleList, {
      organizationId: "org_pro",
      accountStatus: "invited",
    })
    expect(invited.items.map((p) => p.id)).toContain(person.id)
    await ok(peopleInviteResend, {
      organizationId: "org_pro",
      personId: person.id,
    })
    await refused(
      peopleInviteResend,
      { organizationId: "org_pro", personId: debtor() },
      "not_invited"
    )
  })

  test("a full plan refuses another invitation", async () => {
    mock.signIn("per_ayse")
    await mock.db.plans.update((q) => q.where({ id: "starter" }), {
      data(draft) {
        draft.limits.activeStudents = { kind: "limited", max: 97 }
      },
    })
    await refused(
      peopleInvite,
      {
        centerId: "ctr_starter_moda",
        firstName: "Ada",
        lastName: "Ersoy",
        email: "ada.ersoy@example.com",
      },
      "plan_limit"
    )
  })
})
