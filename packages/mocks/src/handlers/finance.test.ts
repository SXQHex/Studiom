import { packagesList } from "@workspace/contracts/commerce"
import {
  packageFreeze,
  packageSell,
  packageUnfreeze,
  paymentRecord,
} from "@workspace/contracts/finance"
import type { Operation } from "@workspace/contracts/operation"
import { peopleProfile } from "@workspace/contracts/profile"
import {
  bookingsCancel,
  bookingsCreate,
  sessionsGet,
} from "@workspace/contracts/schedule"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"
import { sessionDay } from "../rules/booking"

const now = new Date("2026-11-30T06:00:00.000Z")
const today = "2026-11-30"
const origin = "http://studiom.test"
const pro = "ctr_pro_kadikoy"
const starter = "ctr_starter_moda"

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

function first<Item>(items: readonly Item[]): Item {
  const [item] = items
  if (item === undefined) throw new Error("nothing seeded")
  return item
}

function memberOf(centerId: string, index = 0): string {
  const members = mock.db.bindings
    .findMany((q) => q.where({ status: "active" }))
    .filter((b) => b.scope === "member" && b.homeCenterId === centerId)
  const member = members[index]
  if (!member) throw new Error("no member")
  return member.personId
}

describe("selling", () => {
  test("a part payment leaves a debt that can be collected", async () => {
    const personId = memberOf(pro)
    const sale = await ok(packageSell, {
      centerId: pro,
      personId,
      templateId: "tpl_pro_dance8",
      payment: { amountMinor: 100_000, method: "cash" },
    })
    expect(sale.package).toMatchObject({
      startsOn: today,
      expiresOn: "2026-12-30",
      creditsTotal: 8,
      status: "active",
    })
    expect(sale.debt).toMatchObject({
      amount: { amountMinor: 220_000, currency: "TRY" },
      dueOn: "2026-12-14",
    })
    const debtId = sale.debt?.id ?? ""
    await refused(
      paymentRecord,
      { debtId, amountMinor: 220_001, method: "card" },
      "overpayment"
    )
    const part = await ok(paymentRecord, {
      debtId,
      amountMinor: 20_000,
      method: "card",
    })
    expect(part.debt.amount.amountMinor).toBe(200_000)
    const rest = await ok(paymentRecord, {
      debtId,
      amountMinor: 200_000,
      method: "transfer",
    })
    expect(rest.debt.status).toBe("closed")
    await refused(
      paymentRecord,
      { debtId, amountMinor: 1, method: "cash" },
      "debt_closed"
    )
  })

  test("a changed price needs a reason", async () => {
    const body = {
      centerId: pro,
      personId: memberOf(pro, 1),
      templateId: "tpl_pro_dance8",
    }
    await refused(
      packageSell,
      { ...body, amountMinor: 300_000 },
      "reason_required"
    )
    await ok(packageSell, { ...body, amountMinor: 300_000, reason: "Sadakat" })
    const free = await ok(packageSell, {
      ...body,
      amountMinor: 0,
      reason: "Hediye",
    })
    expect(free.debt).toBeNull()
  })

  test("Starter has no discounts", async () => {
    mock.signIn("per_ayse")
    await refused(
      packageSell,
      {
        centerId: starter,
        personId: memberOf(starter),
        templateId: "tpl_starter_8",
        amountMinor: 100_000,
        reason: "İndirim",
      },
      "plan_feature"
    )
  })

  test("a renewal starts where the old package ends", async () => {
    const old = first(
      mock.db.packages
        .findMany((q) => q.where({ centerId: pro, status: "active" }))
        .filter((p) => p.expiresOn > today)
    )
    const { package: next } = await ok(packageSell, {
      centerId: pro,
      personId: old.personId,
      templateId: old.templateId,
      renewsPackageId: old.id,
    })
    expect(next.startsOn).toBe(old.expiresOn)
  })

  test("only templates sold at the center, to members, from today", async () => {
    const body = { centerId: pro, personId: memberOf(pro) }
    await refused(
      packageSell,
      { ...body, templateId: "tpl_starter_8" },
      "template_not_sold_here"
    )
    await refused(
      packageSell,
      { ...body, templateId: "tpl_pro_dance8", startsOn: "2026-11-29" },
      "in_past"
    )
    await refused(
      packageSell,
      { ...body, personId: "per_ayse", templateId: "tpl_pro_dance8" },
      "not_a_member"
    )
  })
})

async function freshPackage(personId: string, templateId: string) {
  const sale = await ok(packageSell, {
    centerId: pro,
    personId,
    templateId,
    payment: { amountMinor: 100_000, method: "cash" },
  })
  return sale.package
}

describe("freezing", () => {
  test("a freeze extends the package, cancels its bookings and can end early", async () => {
    const personId = memberOf(pro, 3)
    // Only this package may pay, so the booking surely draws from it.
    mock.db.packages.deleteMany((q) => q.where({ personId }))
    mock.db.bookings.deleteMany((q) => q.where({ personId }))
    const pkg = await freshPackage(personId, "tpl_pro_reformer10")
    const session = first(
      mock.db.sessions.findMany(
        (q) =>
          q.where({
            disciplineId: "dis_pro_reformer",
            status: "scheduled",
            startsAt: (startsAt) => startsAt > "2026-12-01",
          }),
        { orderBy: { startsAt: "asc" } }
      )
    )
    mock.db.bookings.deleteMany((q) => q.where({ sessionId: session.id }))
    await ok(bookingsCreate, { sessionId: session.id, personId, seat: "R1" })

    await refused(
      packageFreeze,
      { packageId: pkg.id, days: 15 },
      "freeze_limit"
    )
    const frozen = await ok(packageFreeze, { packageId: pkg.id, days: 10 })
    expect(frozen.cancelledBookings).toBe(1)
    expect(frozen.package).toMatchObject({
      status: "frozen",
      creditsUsed: 0,
      freeze: { from: today, until: "2026-12-10" },
      expiresOn: "2027-01-24",
    })
    await refused(
      packageFreeze,
      { packageId: pkg.id, days: 1 },
      "already_frozen"
    )
    mock.signIn(personId)
    const during = await ok(sessionsGet, { sessionId: session.id })
    expect(during.viewer?.eligibility.reason).toBe("package_frozen")
    // Sessions after the freeze can already be booked with it.
    const later = first(
      mock.db.sessions.findMany((q) =>
        q.where({
          disciplineId: "dis_pro_reformer",
          status: "scheduled",
          startsAt: (startsAt) =>
            sessionDay(startsAt, "Europe/Istanbul") >= "2026-12-10",
        })
      )
    )
    const after = await ok(sessionsGet, { sessionId: later.id })
    expect(after.viewer?.eligibility.packageIds).toContain(pkg.id)

    mock.signIn("per_mert")
    mock.setNow(new Date("2026-12-03T06:00:00.000Z"))
    const ended = await ok(packageUnfreeze, { packageId: pkg.id })
    expect(ended).toMatchObject({
      status: "active",
      freeze: null,
      freezeDaysUsed: 10,
      expiresOn: "2027-01-24",
    })
    await refused(packageUnfreeze, { packageId: pkg.id }, "not_frozen")
  })

  test("using the last credit after the freeze does not lift it", async () => {
    const personId = memberOf(pro, 10)
    mock.db.packages.deleteMany((q) => q.where({ personId }))
    mock.db.bookings.deleteMany((q) => q.where({ personId }))
    const pkg = await freshPackage(personId, "tpl_pro_reformer10")
    await mock.db.packages.update((q) => q.where({ id: pkg.id }), {
      data(draft) {
        draft.creditsTotal = 1
      },
    })
    await ok(packageFreeze, { packageId: pkg.id, days: 5 })
    const later = first(
      mock.db.sessions.findMany(
        (q) =>
          q.where({
            disciplineId: "dis_pro_reformer",
            status: "scheduled",
            startsAt: (startsAt) =>
              sessionDay(startsAt, "Europe/Istanbul") >= "2026-12-07",
          }),
        { orderBy: { startsAt: "asc" } }
      )
    )
    mock.db.bookings.deleteMany((q) => q.where({ sessionId: later.id }))
    const booked = await ok(bookingsCreate, {
      sessionId: later.id,
      personId,
      seat: "R1",
    })
    const stored = () =>
      mock.db.packages.findFirst((q) => q.where({ id: pkg.id }))
    expect(stored()?.status).toBe("frozen")
    await ok(bookingsCancel, { bookingId: booked.id })
    expect(stored()).toMatchObject({ status: "frozen", creditsUsed: 0 })
    await ok(packageUnfreeze, { packageId: pkg.id })
  })

  test("a finished freeze no longer shows as frozen", async () => {
    const pkg = await freshPackage(memberOf(pro, 4), "tpl_pro_dance8")
    await ok(packageFreeze, { packageId: pkg.id, days: 2 })
    mock.setNow(new Date("2026-12-05T06:00:00.000Z"))
    const { items } = await ok(packagesList, { personId: pkg.personId })
    expect(items.find((p) => p.id === pkg.id)?.status).toBe("active")
    const profile = await ok(peopleProfile, {
      organizationId: pkg.organizationId,
      personId: pkg.personId,
    })
    expect(profile.packages.find((p) => p.id === pkg.id)).toMatchObject({
      status: "active",
      freeze: null,
    })
  })

  test("a plan or a package without freezing refuses", async () => {
    const course = await freshPackage(memberOf(pro, 5), "tpl_pro_salsa_course")
    await refused(
      packageFreeze,
      { packageId: course.id, days: 1 },
      "freeze_not_offered"
    )
    mock.signIn("per_ayse")
    const small = first(
      mock.db.packages.findMany((q) =>
        q.where({ centerId: starter, status: "active" })
      )
    )
    await refused(
      packageFreeze,
      { packageId: small.id, days: 1 },
      "plan_feature"
    )
  })
})
