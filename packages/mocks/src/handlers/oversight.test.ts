import { packagesList } from "@workspace/contracts/commerce"
import type { Operation } from "@workspace/contracts/operation"
import {
  auditList,
  exceptionRowsList,
  reportGet,
} from "@workspace/contracts/oversight"
import {
  packageTemplateRowsList,
  packageTemplateSave,
  packageTemplateStatusSet,
} from "@workspace/contracts/package-templates"
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"
import type { z } from "zod"

import { createMockServer } from "../node"

const now = new Date("2026-11-30T06:00:00.000Z")
const origin = "http://studiom.test"

let mock: Awaited<ReturnType<typeof createMockServer>>
beforeAll(async () => {
  mock = await createMockServer(now)
  mock.server.listen({ onUnhandledFrame: "error" })
})
afterAll(() => mock.server.close())
beforeEach(() => {
  mock.setNow(now)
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

const dance8 = {
  organizationId: "org_pro",
  id: "tpl_pro_dance8",
  name: "Dans 8 seans",
  kind: "standard" as const,
  disciplineIds: ["dis_pro_salsa", "dis_pro_bachata", "dis_pro_tango"],
  credits: { kind: "limited" as const, count: 8 },
  validityDays: 30,
  freezeDays: 14,
  cancelHours: 4,
  centerIds: ["ctr_pro_kadikoy"],
  suggestedPrice: { amountMinor: 320_000, currency: "TRY" as const },
  makeup: { allowed: true as const, max: 2 },
}

describe("package templates (T31)", () => {
  test("a change is a new version; sold rights keep the old one", async () => {
    mock.signIn("per_mert")
    await refused(packageTemplateSave, dance8, "no_change")
    const saved = await ok(packageTemplateSave, {
      ...dance8,
      suggestedPrice: { amountMinor: 350_000, currency: "TRY" },
    })
    expect(saved).toMatchObject({ version: 2, status: "active" })

    const { items } = await ok(packageTemplateRowsList, {
      organizationId: "org_pro",
    })
    const row = items.find((t) => t.id === dance8.id)
    expect(row?.version).toBe(2)
    expect(row?.activeRights).toBeGreaterThan(0)
    expect(row?.olderVersionRights).toBe(row?.activeRights)
    // One row per template, whatever its versions.
    expect(items.filter((t) => t.id === dance8.id)).toHaveLength(1)

    const sold = await ok(packagesList, { organizationId: "org_pro" })
    expect(
      sold.items
        .filter((p) => p.templateId === dance8.id)
        .every((p) => p.templateVersion === 1)
    ).toBe(true)
  })

  test("prices follow the centers' currency; freezing needs the plan", async () => {
    mock.signIn("per_deniz")
    await refused(
      packageTemplateSave,
      {
        ...dance8,
        id: undefined,
        organizationId: "org_business",
        name: "Karma 6",
        disciplineIds: ["dis_biz_salsa"],
        centerIds: ["ctr_biz_besiktas", "ctr_biz_berlin"],
      },
      "invalid_currency"
    )
    mock.signIn("per_ayse")
    await refused(
      packageTemplateSave,
      {
        ...dance8,
        id: undefined,
        organizationId: "org_starter",
        name: "Hatha 4",
        disciplineIds: ["dis_starter_hatha"],
        centerIds: ["ctr_starter_moda"],
      },
      "plan_feature"
    )
  })

  test("archiving stops sales and keeps the row", async () => {
    mock.signIn("per_mert")
    const archived = await ok(packageTemplateStatusSet, {
      id: "tpl_pro_reformer10",
      status: "archived",
    })
    expect(archived.status).toBe("archived")
    await refused(
      packageTemplateStatusSet,
      { id: "tpl_pro_reformer10", status: "archived" },
      "no_change"
    )
  })

  test("someone without an organization binding cannot read them", async () => {
    mock.signIn("per_zeynep")
    expect(
      (await post(packageTemplateRowsList, { organizationId: "org_pro" }))
        .status
    ).toBe(403)
  })
})

describe("oversight (T33–T35)", () => {
  test("exceptions name who did it and why, and filter", async () => {
    mock.signIn("per_ozan")
    const all = await ok(exceptionRowsList, { organizationId: "org_business" })
    expect(new Set(all.items.map((e) => e.kind)).size).toBeGreaterThan(4)
    for (const row of all.items) {
      expect(row.actorName).not.toBe("")
      expect(row.reason).not.toBe("")
    }
    const refunds = await ok(exceptionRowsList, {
      organizationId: "org_business",
      centerId: "ctr_biz_cankaya",
      kind: "refund",
    })
    expect(refunds.items.length).toBeGreaterThan(0)
    expect(
      refunds.items.every(
        (e) => e.kind === "refund" && e.centerName === "Çankaya"
      )
    ).toBe(true)
  })

  test("the organization's audit holds reads; a center's does not", async () => {
    mock.signIn("per_ozan")
    const access = await ok(auditList, {
      organizationId: "org_business",
      kind: "access",
    })
    expect(access.total).toBeGreaterThan(0)
    expect(access.items[0]).toMatchObject({
      action: "person_opened",
      actorName: "Ozan Güneş",
      actorRole: "org_manager",
    })
    const own = await ok(auditList, {
      organizationId: "org_business",
      query: "Deniz",
      module: "organizations",
    })
    expect(own.items.some((e) => e.selfAssigned)).toBe(true)

    // A center filter keeps the organization's reads of that center.
    const centerReads = await ok(auditList, {
      organizationId: "org_business",
      centerId: "ctr_biz_cankaya",
      kind: "access",
    })
    expect(centerReads.items.length).toBeGreaterThan(0)

    mock.signIn("per_anna")
    const berlin = await ok(auditList, {
      organizationId: "org_business",
      centerId: "ctr_biz_berlin",
    })
    expect(berlin.items.every((e) => e.kind === "action")).toBe(true)
    expect(
      (await post(auditList, { organizationId: "org_business" })).status
    ).toBe(403)
  })

  test("reports follow the plan", async () => {
    mock.signIn("per_ayse")
    const basic = await ok(reportGet, {
      organizationId: "org_starter",
      centerId: "ctr_starter_moda",
      days: 30,
    })
    expect(basic).toMatchObject({ tier: "basic", instructors: null })
    expect(basic.totals.sessions).toBeGreaterThan(0)

    mock.signIn("per_ozan")
    const merged = await ok(reportGet, {
      organizationId: "org_business",
      days: 30,
    })
    expect(merged.tier).toBe("consolidated")
    expect(merged.centers?.map((c) => c.name)).toEqual(
      expect.arrayContaining(["Beşiktaş", "Çankaya", "Berlin"])
    )
    // Lira and euro are summed apart.
    expect(merged.totals.sales.map((m) => m.currency)).toEqual(["EUR", "TRY"])
  })
})
