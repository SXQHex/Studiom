import { debtsList, packagesList } from "@workspace/contracts/commerce"
import { exceptionsList } from "@workspace/contracts/exception"
import {
  centerPriceSet,
  centerPricesList,
  creditApply,
  memberCreditsList,
  packageChange,
  packageChangePreview,
  debtCorrect,
  packageAdjustCredits,
  packageFreeze,
  packageRefund,
  packageSell,
  packageUnfreeze,
  paymentRecord,
  refundPreview,
} from "@workspace/contracts/finance"
import type { Operation } from "@workspace/contracts/operation"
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

const exceptionsOf = (subjectPersonId: string) =>
  mock.db.exceptions
    .findMany((q) => q.where({ subjectPersonId }))
    .map((e) => e.kind)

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

  test("a discount and a free grant need a reason and go on record", async () => {
    const personId = memberOf(pro, 1)
    const body = { centerId: pro, personId, templateId: "tpl_pro_dance8" }
    await refused(
      packageSell,
      { ...body, amountMinor: 300_000 },
      "reason_required"
    )
    await ok(packageSell, {
      ...body,
      amountMinor: 300_000,
      reason: "Sadakat",
    })
    const free = await ok(packageSell, {
      ...body,
      amountMinor: 0,
      reason: "Telafi hediyesi",
    })
    expect(free.debt).toBeNull()
    expect(exceptionsOf(personId)).toEqual(
      expect.arrayContaining(["discount", "free_grant"])
    )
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

  test("selling, collecting and refunding are separate rights", async () => {
    // Zeynep sells and collects; refunds are the manager's here.
    mock.signIn("per_zeynep")
    const body = {
      centerId: pro,
      personId: memberOf(pro, 9),
      templateId: "tpl_pro_dance8",
    }
    const sale = await ok(packageSell, {
      ...body,
      payment: { amountMinor: 100, method: "cash" },
    })
    const refund = {
      packageId: sale.package.id,
      amountMinor: 0,
      method: "cash" as const,
      reason: "x",
    }
    expect((await post(packageRefund, refund)).status).toBe(403)
    expect(
      (await post(refundPreview, { packageId: sale.package.id })).status
    ).toBe(403)

    const only = (salesRights: ("sell" | "collect" | "refund")[]) =>
      mock.db.bindings.update((q) => q.where({ personId: "per_zeynep" }), {
        data(draft) {
          if (draft.scope === "center") draft.salesRights = salesRights
        },
      })
    await only(["sell"])
    await ok(packageSell, body)
    expect(
      (
        await post(packageSell, {
          ...body,
          payment: { amountMinor: 100, method: "cash" },
        })
      ).status
    ).toBe(403)
    const collect = {
      debtId: sale.debt?.id ?? "",
      amountMinor: 100,
      method: "cash" as const,
    }
    expect((await post(paymentRecord, collect)).status).toBe(403)
    await only(["collect"])
    await ok(paymentRecord, collect)
    expect((await post(packageSell, body)).status).toBe(403)
    await only(["refund"])
    await ok(packageRefund, refund)
    await only(["sell", "collect"])
  })

  test("prices, credits and debt corrections stay with the manager", async () => {
    mock.signIn("per_zeynep")
    const debt = first(
      mock.db.debts.findMany((q) => q.where({ centerId: pro, status: "open" }))
    )
    const attempts = [
      post(centerPriceSet, {
        centerId: pro,
        templateId: "tpl_pro_dance8",
        amountMinor: 320_000,
      }),
      post(debtCorrect, { debtId: debt.id, amountMinor: 0, reason: "x" }),
      post(packageAdjustCredits, {
        packageId: debt.packageId,
        delta: 1,
        reason: "x",
      }),
    ]
    const results = await Promise.all(attempts)
    expect(results.map((r) => r.status)).toEqual([403, 403, 403])
  })

  test.each(["per_can", "per_ozan", null])(
    "selling needs a sales right at the center, not %s",
    async (actor) => {
      mock.signIn(actor)
      const result = await post(packageSell, {
        centerId: pro,
        personId: memberOf(pro),
        templateId: "tpl_pro_dance8",
      })
      expect(result.status).toBe(403)
    }
  )
})

describe("center prices", () => {
  test("a price far from the suggested one needs a reason", async () => {
    const body = { centerId: pro, templateId: "tpl_pro_reformer10" }
    await refused(
      centerPriceSet,
      { ...body, amountMinor: 500_000 },
      "reason_required"
    )
    const set = await ok(centerPriceSet, {
      ...body,
      amountMinor: 500_000,
      reason: "Mahalle fiyatı",
    })
    expect(set).toMatchObject({ custom: true, deviates: true })
    const { items } = await ok(centerPricesList, { centerId: pro })
    expect(
      items.find((i) => i.template.id === body.templateId)?.price.amountMinor
    ).toBe(500_000)
    // A sale at the center's own price is not an exception again.
    const personId = memberOf(pro, 2)
    const before = exceptionsOf(personId).length
    await ok(packageSell, { ...body, personId })
    expect(exceptionsOf(personId)).toHaveLength(before)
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
      freezeDaysUsed: 3,
      expiresOn: "2027-01-17",
    })
    await refused(packageUnfreeze, { packageId: pkg.id }, "not_frozen")
  })

  test("using the last credit after the freeze does not lift it", async () => {
    const personId = memberOf(pro, 10)
    mock.db.packages.deleteMany((q) => q.where({ personId }))
    mock.db.bookings.deleteMany((q) => q.where({ personId }))
    const pkg = await freshPackage(personId, "tpl_pro_reformer10")
    await ok(packageAdjustCredits, {
      packageId: pkg.id,
      delta: -9,
      reason: "Deneme",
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

describe("corrections and refunds", () => {
  test("credits are adjusted by hand with a reason", async () => {
    const pkg = await freshPackage(memberOf(pro, 6), "tpl_pro_dance8")
    const body = { packageId: pkg.id, reason: "Telafi hakkı" }
    const more = await ok(packageAdjustCredits, { ...body, delta: 2 })
    expect(more.creditsTotal).toBe(10)
    await refused(
      packageAdjustCredits,
      { ...body, delta: -10 },
      "invalid_credits"
    )
    expect(exceptionsOf(pkg.personId)).toContain("credit_adjustment")
  })

  test("a refund returns unused money, clears the debt and closes the package", async () => {
    const pkg = await freshPackage(memberOf(pro, 7), "tpl_pro_dance8")
    await mock.db.packages.update((q) => q.where({ id: pkg.id }), {
      data(draft) {
        draft.creditsUsed = 2
      },
    })
    // 2 of 8 credits of 3.200 TL are used: 800 TL; 1.000 TL was paid.
    const preview = await ok(refundPreview, { packageId: pkg.id })
    expect(preview).toMatchObject({
      paid: { amountMinor: 100_000 },
      suggested: { amountMinor: 20_000 },
      debtAfter: { amountMinor: 0 },
    })
    const body = {
      packageId: pkg.id,
      method: "cash" as const,
      reason: "Taşındı",
    }
    await refused(
      packageRefund,
      { ...body, amountMinor: 100_001 },
      "refund_too_high"
    )
    const done = await ok(packageRefund, { ...body, amountMinor: 20_000 })
    expect(done.package.status).toBe("closed")
    expect(done.payment).toMatchObject({ kind: "refund", reason: "Taşındı" })
    expect(done.debt?.status).toBe("closed")
    await refused(packageRefund, { ...body, amountMinor: 0 }, "package_closed")
    expect(exceptionsOf(pkg.personId)).toContain("refund")
  })

  test("unpaid use stays owed after a refund", async () => {
    const pkg = await freshPackage(memberOf(pro, 8), "tpl_pro_dance8")
    await mock.db.packages.update((q) => q.where({ id: pkg.id }), {
      data(draft) {
        draft.creditsUsed = 4
      },
    })
    const done = await ok(packageRefund, {
      packageId: pkg.id,
      amountMinor: 0,
      method: "cash",
      reason: "Bıraktı",
    })
    expect(done.debt).toMatchObject({
      status: "open",
      amount: { amountMinor: 60_000 },
    })
    const written = await ok(debtCorrect, {
      debtId: done.debt?.id ?? "",
      amountMinor: 0,
      reason: "Silindi",
    })
    expect(written.status).toBe("closed")
    expect(exceptionsOf(pkg.personId)).toContain("debt_correction")
  })
})

describe("closing after corrections and freezes", () => {
  test("a debt the manager reduced is not raised again by a refund", async () => {
    const pkg = await freshPackage(memberOf(pro, 17), "tpl_pro_dance8")
    await mock.db.packages.update((q) => q.where({ id: pkg.id }), {
      data(draft) {
        draft.creditsUsed = 4
      },
    })
    const debt = first(
      mock.db.debts.findMany((q) => q.where({ packageId: pkg.id }))
    )
    await ok(debtCorrect, {
      debtId: debt.id,
      amountMinor: 10_000,
      reason: "Anlaşma",
    })
    expect(
      (await ok(refundPreview, { packageId: pkg.id })).debtAfter.amountMinor
    ).toBe(10_000)
    const done = await ok(packageRefund, {
      packageId: pkg.id,
      amountMinor: 0,
      method: "cash",
      reason: "Ayrıldı",
    })
    expect(done.debt?.amount.amountMinor).toBe(10_000)
  })

  test("frozen days of an unlimited package are not charged", async () => {
    mock.signIn("per_deniz")
    const { package: pkg } = await ok(packageSell, {
      centerId: "ctr_biz_besiktas",
      personId: memberOf("ctr_biz_besiktas"),
      templateId: "tpl_biz_unlimited",
      payment: { amountMinor: 600_000, method: "card" },
    })
    await ok(packageFreeze, { packageId: pkg.id, days: 7 })
    mock.setNow(new Date("2026-12-07T06:00:00.000Z"))
    const preview = await ok(refundPreview, { packageId: pkg.id })
    expect(preview.suggested.amountMinor).toBe(600_000)
    // Three days after the freeze, three of thirty days are used.
    mock.setNow(new Date("2026-12-10T06:00:00.000Z"))
    const later = await ok(refundPreview, { packageId: pkg.id })
    expect(later.suggested.amountMinor).toBe(540_000)
  })
})

describe("who sees money and exceptions", () => {
  test("program staff see packages without prices and no debts", async () => {
    mock.signIn("per_can")
    expect((await ok(debtsList, { centerId: pro })).total).toBe(0)
    mock.signIn("per_zeynep")
    expect((await ok(debtsList, { centerId: pro })).total).toBeGreaterThan(0)
    await mock.db.bindings.update((q) => q.where({ personId: "per_zeynep" }), {
      data(draft) {
        if (draft.scope === "center") draft.modules = ["program"]
      },
    })
    expect((await ok(debtsList, { centerId: pro })).total).toBe(0)
    const { items } = await ok(packagesList, { centerId: pro })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((p) => p.price.amountMinor === 0)).toBe(true)
    mock.signIn(null)
    expect((await post(debtsList, {})).status).toBe(403)
  })

  test("whoever may write an exception may read it", async () => {
    const read = async (actor: string, organizationId = "org_pro") => {
      mock.signIn(actor)
      return post(exceptionsList, { organizationId })
    }
    await mock.db.bindings.update((q) => q.where({ personId: "per_zeynep" }), {
      data(draft) {
        if (draft.scope === "center") {
          draft.modules = ["sales"]
          draft.salesRights = ["sell"]
        }
      },
    })
    mock.signIn("per_mert")
    await ok(packageAdjustCredits, {
      packageId: first(
        mock.db.packages.findMany((q) =>
          q.where({ centerId: pro, templateId: "tpl_pro_dance8" })
        )
      ).id,
      delta: 1,
      reason: "Telafi",
    })
    mock.signIn("per_zeynep")
    const seller = await ok(exceptionsList, { organizationId: "org_pro" })
    expect(
      seller.items.every((e) =>
        ["discount", "free_grant", "price_deviation"].includes(e.kind)
      )
    ).toBe(true)
    expect((await read("per_can")).status).toBe(403)

    // A center manager reads every kind, of their own center only.
    mock.signIn("per_anna")
    const berlin = await ok(exceptionsList, {
      organizationId: "org_business",
    })
    expect(berlin.items.every((e) => e.centerId === "ctr_biz_berlin")).toBe(
      true
    )
    expect(berlin.items.length).toBeGreaterThan(0)
    expect((await read("per_anna")).status).toBe(403)
  })

  test("a template without refunds refuses them", async () => {
    mock.signIn("per_mert")
    const course = await freshPackage(memberOf(pro, 11), "tpl_pro_salsa_course")
    await refused(refundPreview, { packageId: course.id }, "not_refundable")
    await refused(
      packageRefund,
      { packageId: course.id, amountMinor: 0, method: "cash", reason: "x" },
      "not_refundable"
    )
  })

  test("the organization reads every center", async () => {
    mock.signIn("per_ozan")
    const { items } = await ok(exceptionsList, {
      organizationId: "org_business",
    })
    expect(new Set(items.map((e) => e.centerId)).size).toBeGreaterThan(1)
  })
})

/** A dance package paid in full, with two of its eight credits spent. */
async function usedPackage(index: number) {
  const sale = await ok(packageSell, {
    centerId: pro,
    personId: memberOf(pro, index),
    templateId: "tpl_pro_dance8",
    payment: { amountMinor: 320_000, method: "cash" },
  })
  await mock.db.packages.update((q) => q.where({ id: sale.package.id }), {
    data(draft) {
      draft.creditsUsed = 2
    },
  })
  return sale.package
}

describe("changing a package", () => {
  // Earlier tests set their own center prices.
  beforeAll(() => {
    mock.db.centerPrices.deleteMany((q) => q.where({ centerId: pro }))
  })

  test("unused money pays the new package and the rest is asked", async () => {
    const old = await usedPackage(12)
    const body = { packageId: old.id, templateId: "tpl_pro_reformer10" }
    // 2.400 TL unused against 7.500 TL.
    expect(await ok(packageChangePreview, body)).toMatchObject({
      applied: { amountMinor: 240_000 },
      due: { amountMinor: 510_000 },
      surplus: { amountMinor: 0 },
    })
    const done = await ok(packageChange, {
      ...body,
      payment: { amountMinor: 10_000, method: "card" },
    })
    expect(done.previous.status).toBe("closed")
    expect(done.package).toMatchObject({ startsOn: today, status: "active" })
    expect(done.debt?.amount.amountMinor).toBe(500_000)
    expect(done.credit).toBeNull()
    const records = mock.db.payments.findMany((q) =>
      q.where({ packageId: done.package.id })
    )
    expect(records.map((p) => [p.method, p.amount.amountMinor])).toEqual([
      ["credit", 240_000],
      ["card", 10_000],
    ])
  })

  test("a surplus stays as credit and can be set off against a debt", async () => {
    const old = await usedPackage(13)
    await ok(centerPriceSet, {
      centerId: pro,
      templateId: "tpl_pro_reformer10",
      amountMinor: 200_000,
      reason: "Deneme fiyatı",
    })
    const done = await ok(packageChange, {
      packageId: old.id,
      templateId: "tpl_pro_reformer10",
    })
    expect(done.debt).toBeNull()
    expect(done.credit).toMatchObject({
      status: "open",
      amount: { amountMinor: 40_000 },
    })
    const other = await ok(packageSell, {
      centerId: pro,
      personId: old.personId,
      templateId: "tpl_pro_dance8",
      payment: { amountMinor: 300_000, method: "cash" },
    })
    const creditId = done.credit?.id ?? ""
    const debtId = other.debt?.id ?? ""
    await refused(
      creditApply,
      { creditId, debtId, amountMinor: 30_000 },
      "overpayment"
    )
    const applied = await ok(creditApply, { creditId, debtId })
    expect(applied.debt.status).toBe("closed")
    expect(applied.credit.amount.amountMinor).toBe(20_000)
    const list = await ok(memberCreditsList, { personId: old.personId })
    expect(list.items.map((c) => c.amount.amountMinor)).toEqual([20_000])
    await refused(creditApply, { creditId, debtId }, "debt_closed")
  })

  /** A paid, unused course package, whose template refuses refunds. */
  test("a surplus of a refund-free package is the manager's decision", async () => {
    const sell = (index: number) =>
      ok(packageSell, {
        centerId: pro,
        personId: memberOf(pro, index),
        templateId: "tpl_pro_salsa_course",
        payment: { amountMinor: 560_000, method: "cash" },
      })
    const course = await sell(15)
    const body = {
      packageId: course.package.id,
      templateId: "tpl_pro_dance8",
    }
    expect(await ok(packageChangePreview, body)).toMatchObject({
      needsManager: true,
      surplus: { amountMinor: 240_000 },
    })
    mock.signIn("per_zeynep")
    await refused(packageChange, body, "manager_decision")
    mock.signIn("per_mert")
    // By default the money stays the member's.
    const kept = await ok(packageChange, body)
    expect(kept.credit?.amount.amountMinor).toBe(240_000)

    const other = await sell(16)
    const forfeit = {
      packageId: other.package.id,
      templateId: "tpl_pro_dance8",
      surplus: "forfeit" as const,
    }
    await refused(packageChange, forfeit, "reason_required")
    const done = await ok(packageChange, {
      ...forfeit,
      reason: "Kampanya şartı",
    })
    expect(done.credit).toBeNull()
    expect(exceptionsOf(other.package.personId)).toContain("credit_forfeit")
  })

  test("the same template, forfeiting without need and a plan without changes refuse", async () => {
    const old = await usedPackage(14)
    await refused(
      packageChange,
      { packageId: old.id, templateId: "tpl_pro_dance8" },
      "same_template"
    )
    await refused(
      packageChange,
      {
        packageId: old.id,
        templateId: "tpl_pro_reformer10",
        surplus: "forfeit",
        reason: "x",
      },
      "nothing_to_forfeit"
    )
    mock.signIn("per_ayse")
    const small = first(
      mock.db.packages.findMany((q) =>
        q.where({ centerId: starter, templateId: "tpl_starter_8" })
      )
    )
    await refused(
      packageChange,
      { packageId: small.id, templateId: "tpl_starter_unlimited" },
      "plan_feature"
    )
  })
})
